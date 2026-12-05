// Museum backend transport. Returns validated data/assets and never changes tour, UI, highlights or playback.
import {DetailId, Exhibit} from "./MuseumExhibits";
export interface Exchange {exhibitId: string; question: string; answer: string;}
export interface QuestionRequest {mode: string; exhibitId: string; turnId: number; question: string; selectedDetailId: DetailId | null; lastExchange: Exchange | null;}
export interface AnswerReply {turnId: number; exhibitId: string; answer: string; pointTo: DetailId | null; voiceToken?: string;}
export class MuseumVoiceClient {
  private internet: InternetModule | null = null;
  private media: RemoteMediaModule | null = null;
  constructor(private host: BaseScriptComponent, private base: string, private token: string) {}
  public isConfigured(): boolean { return /^https:\/\/[^\s?#]+\/?$/.test(this.base) && !!this.token; }
  private initialize(): void {
    if (!this.isConfigured()) throw new Error("Configure HTTPS museum backend and demo token first.");
    this.internet = this.internet || require("LensStudio:InternetModule");
    this.media = this.media || require("LensStudio:RemoteMediaModule");
  }
  public async ask(request: QuestionRequest, exhibit: Exhibit): Promise<AnswerReply> {
    this.initialize();
    const operation = this.internet.fetch(this.url("museum-guide-ask"), {method: "POST", headers: {"Content-Type": "application/json", "X-Museum-Demo": this.token}, body: JSON.stringify(request)}).then(async response => {
      if (response.status !== 200) throw new Error("Question HTTP " + response.status);
      const reply = await response.json() as AnswerReply;
      if (reply.turnId !== request.turnId || reply.exhibitId !== request.exhibitId || typeof reply.answer !== "string" || reply.answer.length > 400) throw new Error("Invalid answer identity or text.");
      reply.pointTo = reply.pointTo && Object.prototype.hasOwnProperty.call(exhibit.details, reply.pointTo) ? reply.pointTo : null;
      return reply;
    });
    return this.withTimeout(operation);
  }
  public voice(request: {mode: string; exhibitId: string; turnId: number; answer: string; voiceToken?: string}): Promise<AudioTrackAsset> {
    this.initialize();
    const operation = new Promise<AudioTrackAsset>((resolve, reject) => {
      const http = RemoteServiceHttpRequest.create();
      http.url = this.url("museum-guide-voice");
      http.method = RemoteServiceHttpRequest.HttpRequestMethod.Post;
      http.setHeader("Content-Type", "application/json");
      http.setHeader("X-Museum-Demo", this.token);
      http.body = JSON.stringify(request);
      this.internet.performHttpRequest(http, response => {
        if (response.statusCode !== 200 || !/audio\/wav|audio\/x-wav/i.test(response.contentType)) { reject(new Error("Voice request failed.")); return; }
        this.media.loadResourceAsAudioTrackAsset(response.asResource(), resolve, message => reject(new Error(message)));
      });
    });
    return this.withTimeout(operation);
  }
  private url(path: string): string { return this.base.replace(/\/+$/, "") + "/" + path; }
  private withTimeout<T>(operation: Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      let settled = false;
      const timer = this.host.createEvent("DelayedCallbackEvent");
      timer.bind(() => { if (!settled) { settled = true; reject(new Error("The request timed out.")); } });
      timer.reset(15);
      operation.then(value => { if (!settled) { settled = true; timer.cancel(); resolve(value); } }, error => { if (!settled) { settled = true; timer.cancel(); reject(error); } });
    });
  }
}

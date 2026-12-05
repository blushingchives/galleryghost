import {MuseumSpatialOverlays} from "./MuseumSpatialOverlays";
// Owns the visitor session and audio cursor. Views emit intentions; only this class changes tour state.
import {MuseumQrCamera} from "./MuseumQrCamera";
import {MuseumGuideUI} from "./MuseumGuideUI";
import {MuseumExhibitLabelUI} from "./MuseumExhibitLabelUI";
import {MuseumArtworkView} from "./MuseumArtworkView";
import {MuseumDinosaurView} from "./MuseumDinosaurView";
import {MuseumExhibitView} from "./MuseumExhibitView";
import {MuseumGuideMotion} from "./MuseumGuideMotion";
import {EXHIBITS, Exhibit, DetailId} from "./MuseumExhibits";
import {MuseumNarration} from "./MuseumNarration";
import {isLikelyQuestion, normalizeQuestion} from "./MuseumQuestionFilter";
import {MuseumSpeechInput} from "./MuseumSpeechInput";
import {MuseumVoiceClient, Exchange} from "./MuseumVoiceClient";

// QR centers in the custom museum, matching NativeMuseum/merge.cjs.
const PREVIEW_QR_CENTERS: Record<string, [number, number, number]> = {
  great_wave: [-20, -37, -593.8],
  wheat_field_with_cypresses: [383, -63, -486],
  michelangelo_david: [879, -100, -355],
};

function floorDistance(a: vec3, b: vec3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

@component
export class MuseumGuideMain extends BaseScriptComponent {
  @input @allowUndefined @hint("Visitor controls, wired by the scene bootstrap") controls: MuseumGuideUI;
  @input @allowUndefined @hint("World tracked view camera") viewCamera: Camera;
  @input @allowUndefined @hint("The Great Wave authored display") greatWave: MuseumArtworkView;
  @input @allowUndefined @hint("Wheat Field authored display") wheatField: MuseumArtworkView;
  @input @allowUndefined @hint("Persistent dinosaur spatial target and anatomical cues") dinosaurView: MuseumDinosaurView;
  @input @allowUndefined @hint("Hokusai label") greatWaveLabel: MuseumExhibitLabelUI;
  @input @allowUndefined @hint("Van Gogh label") wheatFieldLabel: MuseumExhibitLabelUI;
  @input @allowUndefined @hint("Dinosaur exhibit label") dinosaurLabel: MuseumExhibitLabelUI;
  @input @allowUndefined @hint("Guide motion on the authored guide wrapper") guideMotion: MuseumGuideMotion;
  @input @allowUndefined @hint("Dedicated narration component") narrationAudio: AudioComponent;
  @input @allowUndefined @hint("Dedicated quiet UI feedback component") feedbackAudio: AudioComponent;
  @input @allowUndefined @hint("Optional locally recorded perspective answer") perspectiveAudio: AudioTrackAsset;
  @input @allowUndefined @hint("Tyrannosaurus introduction sentence one") trexIntro1Audio: AudioTrackAsset;
  @input @allowUndefined @hint("Tyrannosaurus introduction sentence two") trexIntro2Audio: AudioTrackAsset;
  @input @allowUndefined @hint("Tyrannosaurus introduction sentence three") trexIntro3Audio: AudioTrackAsset;
  @input @allowUndefined @hint("Recorded tail-balance answer") trexAnswerAudio: AudioTrackAsset;
  @input @hint("Continuous head direction dwell before engaging, in seconds") dwellSeconds: number = 1;
  @input @hint("Maximum distance to engage an artwork, centimetres") engageDistanceCm: number = 500;
  @input @hint("Narration and answer volume") audioVolume: number = 0.8;
  @input @hint("Show artwork collision geometry for authoring") debugColliders: boolean = false;
  @input @hint("Museum backend HTTPS base, for example https://tour.example.com/webhook/") webhookBase: string = "";
  @input @hint("Only the demo header token; never a provider API key") demoToken: string = "";

  @input @hint("Enable experimental hands-free ASR and live answers instead of preset question buttons")
  enableLiveQuestions: boolean = false;

  public activeExhibitId = "";
  public sentenceIndex = 0;
  public turnId = 0;
  public state = "welcome";
  public mode = "";
  public highlightedDetail = "";
  public acceptedReplyCount = 0;
  public rejectedReplyCount = 0;
  private started = false;
  private narrationOn = false;
  private questionsOn = false;
  private listening = false;
  private suspended = false;
  private listenAfter = 0;
  private statusUntil = 0;
  private lastQuestion = "";
  private lastQuestionAt = -Infinity;
  private qrCamera = new MuseumQrCamera();
  private overlays: MuseumSpatialOverlays;
  private physicalTour = false;
  private qrCandidateSince = 0;
  private qrCandidateSeen = -Infinity;
  private activeExhibitPosition: vec3 | null = null;
  private outsideRangeSince: number | null = null;
  private narration: MuseumNarration;
  private speech: MuseumSpeechInput;
  private client: MuseumVoiceClient;
  private lastExchange: Exchange | null = null;
  private dwellId = "";
  private dwellTime = 0;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => {
      const ready = this.createEvent("DelayedCallbackEvent");
      ready.bind(() => this.startSession());
      ready.reset(0.1);
    });
    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("OnPauseEvent").bind(() => {
      this.suspended = true;
      if (!this.started) return;
      this.qrCamera.stop();
      this.leaveExhibit();
    });
    this.createEvent("OnResumeEvent").bind(() => {
      if (!this.suspended) return;
      this.suspended = false;
      if (this.started) this.startExhibitDetection();
    });
    this.createEvent("OnDestroyEvent").bind(() => {
      this.started = false;
      this.qrCamera.stop();
      this.overlays?.destroy();
      this.turnId++;
      if (this.speech) this.speech.stop();
      if (this.narration) this.narration.stop();
    });
  }

  private startSession(): void {
    this.controls = this.controls || this.findComponent("MuseumControlsRoot", MuseumGuideUI.getTypeName());
    this.viewCamera = this.viewCamera || this.findFirstCamera();
    this.greatWave = this.greatWave || this.findComponent("GreatWaveRoot", MuseumArtworkView.getTypeName());
    this.wheatField = this.wheatField || this.findComponent("WheatFieldRoot", MuseumArtworkView.getTypeName());
    this.dinosaurView = this.dinosaurView || this.findComponent("TyrannosaurusExhibitRoot", MuseumDinosaurView.getTypeName());
    this.greatWaveLabel = this.greatWaveLabel || this.findComponent("GreatWaveLabel", MuseumExhibitLabelUI.getTypeName());
    this.wheatFieldLabel = this.wheatFieldLabel || this.findComponent("WheatFieldLabel", MuseumExhibitLabelUI.getTypeName());
    this.dinosaurLabel = this.dinosaurLabel || this.findComponent("TyrannosaurusLabel", MuseumExhibitLabelUI.getTypeName());
    this.guideMotion = this.guideMotion || this.findComponent("MuseumGuideRoot", MuseumGuideMotion.getTypeName());
    if (!this.controls || !this.viewCamera || !this.greatWave || !this.wheatField) {
      print("MuseumGuide: missing authored controls/camera/artwork references; run scene wiring.");
      return;
    }
    this.narrationAudio = this.narrationAudio || this.sceneObject.createComponent("Component.AudioComponent");
    this.feedbackAudio = this.feedbackAudio || this.sceneObject.createComponent("Component.AudioComponent");
    const extraNarration = this.trexIntro1Audio && this.trexIntro2Audio && this.trexIntro3Audio && this.trexAnswerAudio
      ? {michelangelo_david: {intros: [this.trexIntro1Audio, this.trexIntro2Audio, this.trexIntro3Audio], answer: this.trexAnswerAudio}}
      : {};
    this.narration = new MuseumNarration(this.narrationAudio, this.feedbackAudio, this.audioVolume, extraNarration);
    this.speech = new MuseumSpeechInput();
    this.client = new MuseumVoiceClient(this, this.webhookBase, this.demoToken);
    this.controls.onNarrationToggle.add(() => this.setFeatures(!this.narrationOn, this.questionsOn));
    this.controls.onQuestionToggle.add(() => this.setFeatures(this.narrationOn, !this.questionsOn));
    this.controls.onPresetQuestion.add(index => {
      if (!this.canShowPresetQuestion()) return;
      const exhibit = this.exhibit();
      this.submitQuestion((index === 0 ? exhibit.recordedQuestion : exhibit.extraQuestion).question);
    });

    this.views().forEach(view => view.setDebug(this.debugColliders));
    EXHIBITS.forEach(exhibit => this.labelFor(exhibit.id)?.setExhibit(exhibit.title, exhibit.artist));
    this.physicalTour = !global.deviceInfoSystem.isEditor();
    this.overlays = new MuseumSpatialOverlays(this.viewCamera.getSceneObject(), this.physicalTour, this.engageDistanceCm);
    if (this.physicalTour) this.guideMotion?.setVisible(false);
    this.started = true;
    this.mode = "quiet";
    this.state = "browsing";
    if (!this.suspended) this.startExhibitDetection();
    this.paint();
    print("MuseumGuide ready: look down for tour controls.");
  }

  private startExhibitDetection(): void {
    if (this.physicalTour && !this.qrCamera.start(this.viewCamera.getTransform())) {
      this.showStatus("Camera unavailable", 3);
    }
  }

  private setFeatures(narration: boolean, questions: boolean): void {
    const narrationChanged = this.narrationOn !== narration;
    const questionsChanged = this.questionsOn !== questions;
    this.narrationOn = narration;
    this.questionsOn = questions;
    this.mode = narration ? "guided" : "quiet";
    this.controls.setToggles(narration, questions);
    if (questionsChanged && !questions) {
      this.stopListening();
      this.lastExchange = null;
      this.showStatus("");
      if (this.answerInProgress()) {
        this.invalidate();
        this.clearHighlights();
        this.resumeExhibit();
        return;
      }
    }
    if (questionsChanged && questions) this.listenAfter = 0;
    if (narrationChanged && !this.answerInProgress() && this.activeExhibitId) {
      if (narration && !this.guideMotion?.moving) this.playSentence();
      else if (!narration && this.state === "narrating") {
        this.narration.stop();
        this.clearHighlights();
        this.state = "selected";
      }
    }
    this.paint();
  }

  public selectExhibit(id: string, markerPosition?: vec3): void {
    if (!this.started || !EXHIBITS.some(e => e.id === id)) return;
    if (!this.viewFor(id)) return;
    if (this.suspended || id === this.activeExhibitId) return;
    this.invalidate();
    this.clearHighlights();
    this.activeExhibitId = id;
    this.lastQuestion = "";
    this.listenAfter = 0;
    this.showStatus("");
    this.activeExhibitPosition = markerPosition || this.previewQrCenter(id) || this.artwork().getSceneObject().getTransform().getWorldPosition();
    this.outsideRangeSince = null;
    this.overlays.show(this.activeExhibitPosition, this.viewCamera.getTransform().getWorldPosition());
    this.sentenceIndex = 0;
    this.lastExchange = null;
    this.dwellId = id;
    this.dwellTime = 0;
    EXHIBITS.forEach(exhibit => this.labelFor(exhibit.id)?.setActive(exhibit.id === id));
    this.narration.cue("engaged");
    this.state = "selected";
    const token = this.turnId;
    const afterWalk = () => {
      if (!this.isCurrent(token, id)) return;
      if (this.narrationOn && !this.answerInProgress()) this.playSentence();
    };
    if (markerPosition) {
      this.guideMotion?.placeAtMarker(markerPosition, this.viewCamera.getTransform().getWorldPosition());
      afterWalk();
    } else if (this.guideMotion) this.guideMotion.walkToExhibit(id, afterWalk);
    else afterWalk();
    this.paint();
  }

  private canShowPresetQuestion(): boolean {
    return this.started && !this.suspended && !this.enableLiveQuestions && this.questionsOn &&
      !!this.activeExhibitId && !this.guideMotion?.moving && !this.answerInProgress();
  }

  private updateListening(now: number): void {
    if (!this.enableLiveQuestions || !this.questionsOn || !this.activeExhibitId || this.listening ||
      this.answerInProgress() || this.guideMotion?.moving || now < this.listenAfter) return;
    this.listening = true;
    const id = this.activeExhibitId;
    const turn = this.turnId;
    this.speech.start(() => this.showStatus("Listening"), text => {
      this.stopListening();
      this.showStatus("");
      if (!this.isCurrent(turn, id) || !this.questionsOn) return;
      this.listenAfter = getTime() + .3;
      const normalized = normalizeQuestion(text);
      const narrationLine = this.state === "narrating"
        ? normalizeQuestion(this.exhibit().intro[this.sentenceIndex] || "") : "";
      if (normalized && narrationLine.includes(normalized)) return;
      if (!isLikelyQuestion(text, this.exhibit(), !!this.lastExchange)) return;
      if (normalized === this.lastQuestion && getTime() - this.lastQuestionAt < 5) return;
      this.lastQuestion = normalized;
      this.lastQuestionAt = getTime();
      this.submitQuestion(text);
    }, () => {
      this.stopListening();
      this.listenAfter = getTime() + 5;
      this.showStatus("Voice unavailable", 4);
    });
  }

  public async submitQuestion(question: string): Promise<void> {
    if (!this.started || !this.questionsOn || !this.activeExhibitId || !question.trim() || this.answerInProgress()) return;
    this.controls.setPresetQuestions([]);
    this.invalidate();
    this.clearHighlights();
    const token = this.turnId, id = this.activeExhibitId;
    const exhibit = this.exhibit();
    this.state = "thinking";
    this.showStatus("Finding an answer");
    this.paint();

    const local = this.localAnswer(id, question, exhibit);
    if (local) {
      this.acceptAnswer(token, id, question, local.answer, local.target);
      if (local.track) this.narration.play(local.track, () => this.answerDone(token, id));
      else this.narration.playRecorded(id, () => this.answerDone(token, id));
      return;
    }
    if (!this.enableLiveQuestions || !this.client.isConfigured()) {
      this.answerDone(token, id, "Live Q&A unavailable");
      return;
    }
    try {
      const reply = await this.client.ask({mode: "live", exhibitId: id, turnId: token, question, selectedDetailId: null, lastExchange: this.lastExchange}, exhibit);
      if (!this.isCurrent(token, id)) { this.rejectedReplyCount++; return; }
      if (!reply.answer) {
        this.answerDone(token, id, "Try a question about this exhibit");
        return;
      }
      this.acceptAnswer(token, id, question, reply.answer, reply.pointTo);
      const track = await this.client.voice({mode: "live", exhibitId: id, turnId: token, answer: reply.answer, voiceToken: reply.voiceToken});
      if (!this.isCurrent(token, id)) { this.rejectedReplyCount++; return; }
      this.narration.play(track, () => this.answerDone(token, id));
    } catch {
      if (!this.isCurrent(token, id)) { this.rejectedReplyCount++; return; }
      this.answerDone(token, id, this.state === "answering" ? this.lastExchange?.answer : "Live Q&A unavailable");
    }
  }

  private localAnswer(id: string, question: string, exhibit: Exhibit): {answer: string; target: DetailId; track?: AudioTrackAsset} | null {
    const q = normalizeQuestion(question);
    const extra = exhibit.extraQuestion;
    if (q === normalizeQuestion(extra.question)) {
      const track = this.narration.additionalAnswer(id);
      if (track) return {answer: extra.answer, target: extra.pointTo, track};
    }
    if (id === "great_wave" && /\b(?:why|how)\b/.test(q) && /\b(?:small|tiny|perspective|far away)\b/.test(q) && this.perspectiveAudio) {
      return {answer: "Hokusai makes Mount Fuji look small because it is far away, while the much larger wave is close to us.", target: "mount_fuji", track: this.perspectiveAudio};
    }
    const known = id === "great_wave" ? /^(?:where|which).+\b(?:fuji|mountain)\b/.test(q)
      : id === "wheat_field_with_cypresses" ? /^(?:where|which).+\b(?:cypresses|cypress|trees)\b/.test(q)
      : /^(?:where|which).+\b(?:sling|shoulder)\b/.test(q);
    return known || q === normalizeQuestion(exhibit.recordedQuestion.question)
      ? {answer: exhibit.recordedQuestion.answer, target: exhibit.recordedQuestion.pointTo} : null;
  }

  private answerInProgress(): boolean {
    return this.state === "thinking" || this.state === "answering";
  }

  private showStatus(status: string, seconds = 0): void {
    this.statusUntil = seconds ? getTime() + seconds : 0;
    this.controls?.setQuestionStatus(status);
  }

  private stopListening(): void {
    if (this.listening) this.speech.stop();
    this.listening = false;
  }

  private resumeExhibit(): void {
    this.guideMotion?.idle();
    this.state = "selected";
    if (this.activeExhibitId && this.narrationOn) this.playSentence();
    else this.paint();
  }

  public leaveExhibit(): void {
    this.invalidate();
    this.clearHighlights();
    this.activeExhibitId = "";
    this.controls.setPresetQuestions([]);
    this.activeExhibitPosition = null;
    this.overlays?.hide();
    if (this.physicalTour) this.guideMotion?.setVisible(false);
    this.outsideRangeSince = null;
    this.sentenceIndex = 0;
    this.dwellId = "";
    this.dwellTime = 0;
    this.qrCandidateSeen = -Infinity;
    this.lastExchange = null;
    this.lastQuestion = "";
    this.listenAfter = 0;
    this.showStatus("");
    this.state = "browsing";
    EXHIBITS.forEach(exhibit => this.labelFor(exhibit.id)?.setActive(false));
    this.paint();
  }

  public getDebugState(): string {
    let audioPlaying = false, audioPosition = 0;
    if (this.narrationAudio?.audioTrack) {
      audioPlaying = this.narrationAudio.isPlaying();
      if (audioPlaying) audioPosition = this.narrationAudio.position;
    }
    return JSON.stringify({exhibitId: this.activeExhibitId, sentenceIndex: this.sentenceIndex, turnId: this.turnId, state: this.state, narrationOn: this.narrationOn, questionsOn: this.questionsOn, listening: this.listening, mode: this.mode, highlight: this.highlightedDetail, audioPlaying, audioPosition, accepted: this.acceptedReplyCount, rejected: this.rejectedReplyCount});
  }

  private playSentence(): void {
    if (!this.narrationOn || !this.activeExhibitId) return;
    const exhibit = this.exhibit(), token = this.turnId, id = exhibit.id;
    if (this.sentenceIndex >= exhibit.intro.length) {
      this.state = "complete";
      this.paint();
      return;
    }
    this.state = "narrating";
    this.guideMotion?.idle();
    this.narration.playIntro(id, this.sentenceIndex, () => {
      if (!this.isCurrent(token, id) || this.state !== "narrating") return;
      this.sentenceIndex++;
      this.playSentence();
    });
    this.paint();
  }

  private acceptAnswer(token: number, id: string, question: string, answer: string, target: DetailId | null): void {
    if (!this.isCurrent(token, id)) { this.rejectedReplyCount++; return; }
    this.acceptedReplyCount++;
    this.state = "answering";
    this.showStatus("");
    this.lastExchange = {exhibitId: id, question, answer};
    this.highlightedDetail = target || "";
    this.artwork().highlight(this.physicalTour ? null : target);
    const label = this.labelFor(id);
    label?.setDetail(target ? this.exhibit().details[target].label : "");
    if (target && !this.physicalTour) this.guideMotion?.pointAt(this.artwork().detailWorldPosition(target));
    else this.guideMotion?.idle();
    this.paint();
  }

  private answerDone(token: number, id: string, feedback = ""): void {
    if (!this.isCurrent(token, id)) return;
    this.clearHighlights();
    this.listenAfter = getTime() + (feedback ? 5 : .4);
    this.showStatus(feedback, feedback ? 5 : 0);
    this.resumeExhibit();
  }

  private invalidate(): void {
    this.turnId++;
    this.stopListening();
    this.narration?.stop();
    this.guideMotion?.cancelWalk();
  }

  private isCurrent(token: number, id: string): boolean { return this.started && this.turnId === token && this.activeExhibitId === id; }
  private exhibit(): Exhibit { return EXHIBITS.find(e => e.id === this.activeExhibitId) || EXHIBITS[0]; }
  private views(): MuseumExhibitView[] { return [this.greatWave, this.wheatField, this.dinosaurView].filter(view => !!view); }
  private viewFor(id: string): MuseumExhibitView | undefined { return this.views().find(view => view.exhibitId === id); }
  private artwork(): MuseumExhibitView { return this.viewFor(this.activeExhibitId); }
  private labelFor(id: string): MuseumExhibitLabelUI | undefined {
    return id === "great_wave" ? this.greatWaveLabel : id === "wheat_field_with_cypresses" ? this.wheatFieldLabel : this.dinosaurLabel;
  }
  private clearHighlights(): void {
    this.highlightedDetail = "";
    this.views().forEach(view => view.highlight(null));
    EXHIBITS.forEach(exhibit => this.labelFor(exhibit.id)?.setDetail(""));
  }
  private paint(): void {
    if (!this.started) return;
    print("MuseumGuide state " + this.getDebugState());
  }
  private update(): void {
    if (!this.started) return;
    const camera = this.viewCamera.getTransform();
    this.controls.updatePlacement(camera);
    const now = getTime();
    if (this.statusUntil && now >= this.statusUntil) this.showStatus("");
    if (this.suspended) return;
    const origin = camera.getWorldPosition();
    this.updateExhibitRange(origin, now);
    this.overlays.update(origin, now);
    this.dinosaurView?.updateCue(camera, now);
    this.updateListening(now);
    if (this.canShowPresetQuestion()) {
      const exhibit = this.exhibit();
      this.controls.setPresetQuestions([exhibit.recordedQuestion.question, exhibit.extraQuestion.question],
        this.guideMotion?.getTransform(), origin);
    } else this.controls.setPresetQuestions([]);
    if (this.physicalTour) {
      this.updateQrTour(origin, now);
      return;
    }
    const id = this.previewQrHit(origin, camera.forward.uniformScale(-1));
    if (id !== this.dwellId) { this.dwellId = id; this.dwellTime = 0; }
    if (id && id !== this.activeExhibitId) {
      this.dwellTime += getDeltaTime();
      if (this.dwellTime >= this.dwellSeconds) this.selectExhibit(id);
    }
    EXHIBITS.forEach(exhibit => this.labelFor(exhibit.id)?.setProgress(id === exhibit.id && id !== this.activeExhibitId ? this.dwellTime / this.dwellSeconds : 0));
  }
  private previewQrHit(origin: vec3, direction: vec3): string {
    let bestAlignment = 0;
    let nearest = Infinity;
    let selected = "";
    // Approximate QR visibility across the full preview camera frame.
    for (const [id, point] of Object.entries(PREVIEW_QR_CENTERS)) {
      const center = new vec3(...point);
      const distance = floorDistance(origin, center);
      if (distance > this.engageDistanceCm) continue;
      const towardCode = center.sub(origin);
      if (towardCode.length < 1e-5) continue;
      const front = id === "great_wave" ? vec3.forward() : new vec3(-1, 0, 0);
      if (towardCode.dot(front) >= 0) continue;
      const alignment = direction.dot(towardCode.normalize());
      if (alignment <= 0 || alignment < bestAlignment || (alignment === bestAlignment && distance >= nearest)) continue;
      const screen = this.viewCamera.worldSpaceToScreenSpace(center);
      if (!(screen.x >= 0 && screen.x <= 1 && screen.y >= 0 && screen.y <= 1)) continue;
      // A sightline between rooms must pass through the open doorway.
      if ((origin.x < 400) !== (center.x < 400)) {
        const crossing = origin.add(towardCode.uniformScale((400 - origin.x) / towardCode.x));
        if (crossing.z < -400 || crossing.z > -200 || crossing.y > 60 || crossing.y < -160) continue;
      }
      bestAlignment = alignment;
      nearest = distance;
      selected = id;
    }
    return selected;
  }

  private updateQrTour(origin: vec3, now: number): void {
    const candidates = this.qrCamera.update(now)
      ?.map(candidate => ({...candidate, distance: floorDistance(origin, candidate.worldPosition)}))
      .filter(candidate => candidate.distance <= this.engageDistanceCm);
    if (candidates?.length) {
      // Use physical distance only among codes nearly equally aligned with head direction.
      const bestAngle = Math.min(...candidates.map(candidate => candidate.viewAngle));
      const aligned = candidates.filter(candidate => candidate.viewAngle <= bestAngle + 2 * Math.PI / 180);
      const nearest = aligned.reduce((closest, candidate) => candidate.distance < closest.distance ? candidate : closest);
      const active = aligned.find(({hit}) => hit.id === this.activeExhibitId);
      const preferred = active && active.distance <= nearest.distance + 12 ? active : nearest;
      if (preferred) {
        const {id} = preferred.hit;
        if (this.dwellId !== id || now - this.qrCandidateSeen > .55) {
          this.dwellId = id;
          this.qrCandidateSince = now;
        }
        this.qrCandidateSeen = now;
        if (id !== this.activeExhibitId && now - this.qrCandidateSince >= this.dwellSeconds) {
          this.selectExhibit(id, preferred.worldPosition);
        }
      }
    }
  }

  private updateExhibitRange(visitorPosition: vec3, now: number): void {
    if (!this.activeExhibitPosition) return;
    if (floorDistance(visitorPosition, this.activeExhibitPosition) <= this.engageDistanceCm) {
      this.outsideRangeSince = null;
      return;
    }
    // Require a brief, continuous crossing so pose jitter at the boundary does not end the story.
    if (this.outsideRangeSince === null) this.outsideRangeSince = now;
    if (now - this.outsideRangeSince >= .25) this.leaveExhibit();
  }

  private previewQrCenter(id: string): vec3 | undefined {
    const center = PREVIEW_QR_CENTERS[id];
    return center ? new vec3(...center) : undefined;
  }

  private findComponent<T extends Component>(name: string, type: TypeName<T>): T | undefined {
    const visit = (object: SceneObject): T | undefined => {
      if (object.name === name) return object.getComponent(type) || undefined;
      for (let i = 0; i < object.getChildrenCount(); i++) { const found = visit(object.getChild(i)); if (found) return found; }
      return undefined;
    };
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) { const found = visit(global.scene.getRootObject(i)); if (found) return found; }
    return undefined;
  }
  private findFirstCamera(): Camera | undefined {
    const visit = (object: SceneObject): Camera | undefined => {
      const camera = object.getComponent("Component.Camera"); if (camera) return camera;
      for (let i = 0; i < object.getChildrenCount(); i++) { const result = visit(object.getChild(i)); if (result) return result; }
      return undefined;
    };
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) { const camera = visit(global.scene.getRootObject(i)); if (camera) return camera; }
    return undefined;
  }
}

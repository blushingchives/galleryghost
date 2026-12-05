// Dedicated audio ownership. A generation guard prevents stopped audio from advancing a sentence.
export class MuseumNarration {
  private generation = 0;
  private intros: {[id: string]: AudioTrackAsset[]};
  private answers: {[id: string]: AudioTrackAsset};
  private click: AudioTrackAsset;
  private engaged: AudioTrackAsset;
  constructor(private audio: AudioComponent, private feedback: AudioComponent, volume: number, additional: {[id: string]: {intros: AudioTrackAsset[]; answer: AudioTrackAsset}} = {}) {
    this.audio.volume = volume;
    this.audio.playbackMode = Audio.PlaybackMode.LowLatency;
    this.feedback.volume = .12;
    this.feedback.playbackMode = Audio.PlaybackMode.LowLatency;
    this.intros = {
      great_wave: [requireAsset("../MuseumSource/museum-voice/media/great_wave-intro-01.wav") as AudioTrackAsset, requireAsset("../MuseumSource/museum-voice/media/great_wave-intro-02.wav") as AudioTrackAsset, requireAsset("../MuseumSource/museum-voice/media/great_wave-intro-03.wav") as AudioTrackAsset],
      wheat_field_with_cypresses: [requireAsset("../MuseumSource/museum-voice/media/wheat_field_with_cypresses-intro-01.wav") as AudioTrackAsset, requireAsset("../MuseumSource/museum-voice/media/wheat_field_with_cypresses-intro-02.wav") as AudioTrackAsset, requireAsset("../MuseumSource/museum-voice/media/wheat_field_with_cypresses-intro-03.wav") as AudioTrackAsset]
    };
    this.answers = {great_wave: requireAsset("../MuseumSource/museum-voice/media/great_wave-answer.wav") as AudioTrackAsset, wheat_field_with_cypresses: requireAsset("../MuseumSource/museum-voice/media/wheat_field_with_cypresses-answer.wav") as AudioTrackAsset};
    Object.keys(additional).forEach(id => { this.intros[id] = additional[id].intros; this.answers[id] = additional[id].answer; });
    this.click = requireAsset("../GeneratedSFX/MuseumButtonClick.wav") as AudioTrackAsset;
    this.engaged = requireAsset("../GeneratedSFX/MuseumEngaged.wav") as AudioTrackAsset;
  }
  public stop(): void { this.generation++; if (this.audio.audioTrack) { this.audio.setOnFinish(() => {}); this.audio.stop(false); } }
  public play(track: AudioTrackAsset, done: () => void): void {
    this.stop();
    const generation = this.generation;
    this.audio.audioTrack = track;
    this.audio.setOnFinish(() => { if (generation === this.generation) { this.generation++; done(); } });
    this.audio.play(1);
    print("MuseumGuide audio play " + track.name + " duration=" + this.audio.duration);
  }
  public playIntro(id: string, index: number, done: () => void): void {
    const track = this.intros[id]?.[index];
    if (track) this.play(track, done); else print("MuseumGuide: local introduction audio is not wired for " + id);
  }
  public additionalAnswer(id: string): AudioTrackAsset | undefined {
    switch (id) {
      case "great_wave": return requireAsset("../MuseumSource/museum-voice/media/great_wave-boats.wav") as AudioTrackAsset;
      case "wheat_field_with_cypresses": return requireAsset("../MuseumSource/museum-voice/media/wheat_field-foreground.wav") as AudioTrackAsset;
      case "michelangelo_david": return requireAsset("../MuseumSource/museum-voice/media/david-stance.wav") as AudioTrackAsset;
    }
  }
  public playRecorded(id: string, done: () => void): void {
    const track = this.answers[id];
    if (track) this.play(track, done); else done();
  }
  public cue(kind: string): void { if (this.feedback.audioTrack) this.feedback.stop(false); this.feedback.audioTrack = kind === "engaged" ? this.engaged : this.click; this.feedback.play(1); }
}

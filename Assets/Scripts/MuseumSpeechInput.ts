export class MuseumSpeechInput {
  private generation = 0;
  private module: AsrModule | null = null;
  private stopping: Promise<void> = Promise.resolve();

  start(ready: () => void, final: (text: string) => void, error: () => void): void {
    this.stop();
    const token = this.generation;
    let finished = false;
    this.stopping.then(() => {
      if (token !== this.generation) return;
      const complete = (callback: () => void) => {
        if (finished || token !== this.generation) return;
        finished = true;
        callback();
      };
      try {
        this.module = this.module || require("LensStudio:AsrModule");
        const options = AsrModule.AsrTranscriptionOptions.create();
        options.silenceUntilTerminationMs = 750;
        options.mode = AsrModule.AsrMode.HighAccuracy;
        options.onTranscriptionUpdateEvent.add(event => {
          if (event.isFinal) complete(() => final(event.text.trim()));
        });
        options.onTranscriptionErrorEvent.add(() => complete(error));
        this.module.startTranscribing(options);
        if (!finished && token === this.generation) ready();
      } catch {
        complete(error);
      }
    });
  }

  stop(): void {
    this.generation++;
    const module = this.module;
    if (module) this.stopping = this.stopping.then(() => module.stopTranscribing()).catch(() => {});
  }
}

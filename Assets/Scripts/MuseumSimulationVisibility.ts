// Keeps the reconstructed museum exclusive to Lens Studio, independently of live targets and guide cues.
@component
export class MuseumSimulationVisibility extends BaseScriptComponent {
  @input @allowUndefined @hint("Preview-only room shell, ceiling, bench and source frame geometry") sceneryRoot: SceneObject;
  @input @allowUndefined @hint("Hokusai simulation image and mount; excludes the target and highlight") greatWaveVisuals: SceneObject;
  @input @allowUndefined @hint("Van Gogh simulation image and mount; excludes the target and highlight") wheatFieldVisuals: SceneObject;
  @input @allowUndefined @hint("Preview-only sourced dinosaur skeleton; persistent anchors and cues stay outside") dinosaurVisuals: SceneObject;
  @input @hint("Show the simulated museum in Lens Studio Preview; physical devices always keep it hidden") showInPreview: boolean = true;
  public simulationVisible = false;

  onAwake(): void {
    // Authored roots also start disabled. Hide before any OnStart work, then reveal only in the editor.
    this.applyVisibility(false);
    this.createEvent("OnStartEvent").bind(() => this.setSimulationVisible(this.showInPreview));
  }

  public setSimulationVisible(visible: boolean): void {
    this.applyVisibility(visible && global.deviceInfoSystem.isEditor());
    print("Museum simulation " + JSON.stringify({visible: this.simulationVisible, editor: global.deviceInfoSystem.isEditor()}));
  }

  private applyVisibility(visible: boolean): void {
    this.simulationVisible = visible;
    [this.sceneryRoot, this.greatWaveVisuals, this.wheatFieldVisuals, this.dinosaurVisuals].forEach(root => {
      if (root && !isNull(root)) root.enabled = visible;
    });
  }
}

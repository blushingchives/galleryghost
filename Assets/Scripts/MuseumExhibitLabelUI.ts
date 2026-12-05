import {Frame} from "UIKit.lspkg/Scripts/Components/Frame/Frame"
import {CanvasController} from "UIKit.lspkg/Scripts/Utility/CanvasController"
import {child, flex, label} from "./UIKitHelpers"

/** One authored instance per frame. All values are supplied by tour state. */
@component
export class MuseumExhibitLabelUI extends BaseScriptComponent {
  @input @hint("Label panel width in centimeters") panelWidthCm: number = 98
  @input @hint("Label panel height in centimeters") panelHeightCm: number = 18
  private title = "The Great Wave"
  private artist = "Katsushika Hokusai"
  private detail = "Look here to explore"
  private progress = 0
  private active = false
  private titleText?: Text
  private artistText?: Text
  private detailText?: Text
  onAwake(): void { this.createEvent("OnStartEvent").bind(() => this.build()) }
  private build(): void {
    const host = this.getSceneObject()
    new CanvasController(host).ensure(new vec2(this.panelWidthCm, this.panelHeightCm))
    const frame = host.createComponent(Frame.getTypeName()) as Frame
    frame.onInitialized.add(() => {
      frame.innerSize = new vec2(this.panelWidthCm - 2, this.panelHeightCm - 2)
      frame.margin = 0.8
      frame.showCloseButton = false
      const content = child(host, "LabelContent", 0.6)
      const column = flex(content, "LabelLayout", this.panelWidthCm - 6, this.panelHeightCm - 3)
      this.titleText = label(column, "Title", this.title, this.panelWidthCm - 6, 4, 80)
      this.artistText = label(column, "Artist", this.artist, this.panelWidthCm - 6, 3.5, 64)
      this.detailText = label(column, "DwellRingAndDetail", this.detail, this.panelWidthCm - 6, 4, 70)
      column.refreshChildren()
      this.render()
    })
  }
  setExhibit(title: string, artist: string): void { this.title = title; this.artist = artist; this.render() }
  setProgress(fraction: number): void { this.progress = Math.max(0, Math.min(1, fraction)); this.render() }
  setActive(active: boolean): void { this.active = active; this.render() }
  setDetail(label: string): void { this.detail = label; this.render() }
  private render(): void {
    if (this.titleText) this.titleText.text = this.title
    if (this.artistText) this.artistText.text = this.artist
    if (this.detailText) {
      // UIKit has no determinate circular progress widget; use its text glyph path.
      const glyphs = ["â—‹", "â—”", "â—‘", "â—•", "â—"]
      const ring = this.active ? "â—" : glyphs[Math.min(4, Math.floor(this.progress * 4))]
      this.detailText.text = ring + "  " + (this.detail || (this.active ? "Selected" : "Look here to explore"))
    }
  }
}


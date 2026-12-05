import Event from "InteractionKit.lspkg/Utils/Event"
import {CanvasController} from "UIKit.lspkg/Scripts/Utility/CanvasController"
import {ElementContent} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexAlign} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {Switch} from "UIKit.lspkg/Scripts/Components/Switch/Switch"
import {RoundedRectangleVisual} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangleVisual"
import {button, child, flex, item, label} from "./UIKitHelpers"

@component
export class MuseumGuideUI extends BaseScriptComponent {
  @input @hint("Maximum width of the floor controls, centimeters") panelWidthCm: number = 48
  private narrationEvent = new Event<void>()
  private questionEvent = new Event<void>()
  readonly onNarrationToggle = this.narrationEvent.publicApi()
  readonly onQuestionToggle = this.questionEvent.publicApi()
  private presetEvent = new Event<number>()
  readonly onPresetQuestion = this.presetEvent.publicApi()
  private presetHost?: SceneObject
  private presetContent: ElementContent[] = []
  private narrationSwitch?: Switch
  private questionSwitch?: Switch
  private narrationState?: Text
  private questionState?: Text
  private row?: SceneObject
  private statusObject?: SceneObject
  private statusText?: Text
  private narrationOn = false
  private questionsOn = false
  private status = ""
  private introHintUntil = 0

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build())
    this.createEvent("OnDestroyEvent").bind(() => this.statusObject?.destroy())
  }

  private build(): void {
    const host = this.getSceneObject()
    const width = Math.min(42, this.panelWidthCm)
    const height = 7
    new CanvasController(host).ensure(new vec2(width, height))
    const row = flex(host, "TourControls", width, height, true)
    this.row = row.getSceneObject()
    row.columnGap = 2
    const groupWidth = (width - row.columnGap) / 2
    const narration = this.buildSwitch(row, "Narration", groupWidth, height)
    const questions = this.buildSwitch(row, "Q&A", groupWidth, height)
    this.narrationSwitch = narration.control
    this.narrationState = narration.state
    this.questionSwitch = questions.control
    this.questionState = questions.state
    this.narrationSwitch.onFinished.add(explicit => {
      if (explicit && this.narrationSwitch.isOn !== this.narrationOn) this.narrationEvent.invoke()
    })
    this.questionSwitch.onFinished.add(explicit => {
      if (explicit && this.questionSwitch.isOn !== this.questionsOn) this.questionEvent.invoke()
    })
    this.setToggles(this.narrationOn, this.questionsOn)
    row.refreshChildren()
    this.row.enabled = false

    this.statusObject = child(host, "MuseumQuestionStatus")
    this.statusText = this.statusObject.createComponent("Component.Text")
    this.statusText.size = 48
    this.statusText.layoutRect = Rect.create(-28, 28, -4, 4)
    this.statusText.horizontalOverflow = HorizontalOverflow.Wrap
    this.statusText.verticalOverflow = VerticalOverflow.Shrink
    this.statusText.depthTest = false
    this.statusText.renderOrder = 101
    this.introHintUntil = getTime() + 6
    this.setQuestionStatus(this.status)

    this.presetHost = child(host, "MuseumPresetQuestion")
    const questionWidth = 40
    const questionHeight = 9
    const panelHeight = 2 * questionHeight + .25
    new CanvasController(this.presetHost).ensure(new vec2(questionWidth, panelHeight))
    const questionRow = flex(this.presetHost, "PresetQuestionLayout", questionWidth, panelHeight)
    for (let index = 0; index < 2; index++) {
      const preset = button(questionRow, "AskPresetQuestion" + (index + 1), "Ask", questionWidth, questionHeight,
        () => this.presetEvent.invoke(index))
      const content = preset.getSceneObject().getComponent(ElementContent.getTypeName())
      if (content) {
        content.textSize = 86
        this.presetContent.push(content)
      }
    }
    questionRow.refreshChildren()
    this.presetHost.enabled = false
  }

  private buildSwitch(row: FlexLayout, title: string, width: number, height: number): {control: Switch; state: Text} {
    const group = flex(row.getSceneObject(), title + "Control", width, height, true)
    group.alignItems = FlexAlign.Center
    item(row, group.getSceneObject(), width, height)
    const switchWidth = width * .36
    const switchHeight = height * .50
    const labelWidth = width - switchWidth - group.columnGap
    const labels = flex(group.getSceneObject(), title + "Labels", labelWidth, height)
    item(group, labels.getSceneObject(), labelWidth, height)
    const caption = label(labels, title + "Label", title, labelWidth, 3.75, 100)
    const state = label(labels, title + "State", "", labelWidth, 3, 86)
    for (const text of [caption, state]) {
      text.depthTest = false
      text.renderOrder = 101
    }
    labels.refreshChildren()
    const object = child(group.getSceneObject(), title + "Switch")
    item(group, object, switchWidth, switchHeight)
    const control = object.createComponent(Switch.getTypeName()) as Switch
    control.size = new vec3(switchWidth, switchHeight, .5)
    control.initialize()
    control.colliderFitElement = false
    control.colliderSize = new vec3(switchWidth + 5, height + 2, 1)
    control.depthTest = false
    control.depthWrite = false
    control.renderOrder = 100
    const track = control.visual
    const knob = control.knobVisual
    const offColor = new vec4(.82, .88, .91, 1)
    const onColor = new vec4(.32, 1, .8, 1)
    if (track instanceof RoundedRectangleVisual) {
      track.defaultBorderType = "Color"
      track.toggledDefaultBorderType = "Color"
      track.defaultHasBorder = true
      track.toggledDefaultHasBorder = true
      track.borderDefaultColor = offColor
      track.borderToggledDefaultColor = onColor
      track.defaultBorderSize = .18
      track.toggledDefaultBorderSize = .18
    }
    if (knob instanceof RoundedRectangleVisual) {
      knob.defaultBaseType = "Gradient"
      knob.toggledDefaultBaseType = "Gradient"
      knob.defaultGradient = {
        type: "Linear", start: new vec2(-1, 0), end: new vec2(1, 0),
        stop0: {enabled: true, color: offColor, percent: 0},
        stop1: {enabled: true, color: offColor, percent: .5},
        stop2: {enabled: true, color: offColor, percent: 1},
      }
      knob.toggledDefaultGradient = {
        type: "Linear", start: new vec2(-1, 0), end: new vec2(1, 0),
        stop0: {enabled: true, color: onColor, percent: 0},
        stop1: {enabled: true, color: onColor, percent: .5},
        stop2: {enabled: true, color: onColor, percent: 1},
      }
    }
    group.refreshChildren()
    return {control, state}
  }

  setToggles(narration: boolean, questions: boolean): void {
    this.narrationOn = narration
    this.questionsOn = questions
    if (this.narrationSwitch) this.narrationSwitch.isOn = narration
    if (this.questionSwitch) this.questionSwitch.isOn = questions
    this.updateSwitchState(this.narrationState, narration)
    this.updateSwitchState(this.questionState, questions)
  }

  private updateSwitchState(state: Text | undefined, enabled: boolean): void {
    if (!state) return
    state.text = enabled ? "ON" : "OFF"
    state.textFill.color = enabled ? new vec4(.35, 1, .83, 1) : new vec4(.89, .89, .89, 1)
  }

  setQuestionStatus(status: string): void {
    this.status = status
    this.refreshStatus()
  }

  private refreshStatus(): void {
    if (!this.statusText || !this.statusObject) return
    const showHint = !this.status && getTime() < this.introHintUntil
    const message = showHint ? "Look down for Narration and Q&A." : this.status
    if (this.statusText.text !== message) {
      this.statusText.text = message
      this.statusText.size = showHint ? 82 : 48
    }
    this.statusObject.enabled = !!message
  }

  setPresetQuestions(questions: string[], guide?: Transform, eye?: vec3): void {
    if (!this.presetHost || this.presetContent.length !== 2) return
    this.presetHost.enabled = questions.length === 2 && !!guide && !!eye
    if (!this.presetHost.enabled || !guide || !eye) return

    this.presetContent.forEach((content, index) => {
      if (content.text !== questions[index]) content.text = questions[index]
    })
    const guidePosition = guide.getWorldPosition()
    const facing = eye.sub(guidePosition)
    const horizontal = new vec3(facing.x, 0, facing.z)
    const towardVisitor = horizontal.length > 1 ? horizontal.normalize() : vec3.forward()
    const viewerRight = new vec3(towardVisitor.z, 0, -towardVisitor.x)
    const position = guidePosition.add(viewerRight.uniformScale(53))
      .add(towardVisitor.uniformScale(10)).add(new vec3(0, 120, 0))
    const transform = this.presetHost.getTransform()
    transform.setWorldPosition(position)
    transform.setWorldRotation(quat.lookAt(eye.sub(position).normalize(), vec3.up()))
  }

  updatePlacement(camera: Transform): void {
    if (!this.row) return
    const eye = camera.getWorldPosition()
    const view = camera.forward.uniformScale(-1)
    this.row.enabled = view.y < -0.68
    if (this.row.enabled) this.introHintUntil = 0
    this.refreshStatus()
    if (this.statusObject?.enabled) {
      const transform = this.statusObject.getTransform()
      transform.setWorldPosition(camera.getWorldTransform().multiplyPoint(new vec3(0, -20, -135)))
      transform.setWorldRotation(camera.getWorldRotation())
    }
    if (!this.row.enabled) return
    const right = camera.right
    const heading = new vec3(right.z, 0, -right.x).normalize()
    const position = eye.add(heading.uniformScale(72)).add(new vec3(0, -130, 0))
    const transform = this.getSceneObject().getTransform()
    transform.setWorldPosition(position)
    transform.setWorldRotation(quat.lookAt(eye.sub(position).normalize(), vec3.up()))
  }
}

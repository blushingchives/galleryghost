// Project-local UIKit 4.0 composition, verified against installed declarations.
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexDirection, FlexAlign, FlexJustify} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {createChildSceneObjectWithParentLayer} from "UIKit.lspkg/Scripts/Utility/SceneUtilities"

export function child(parent: SceneObject, name: string, z = 0): SceneObject {
  const object = createChildSceneObjectWithParentLayer(name, parent)
  object.getTransform().setLocalPosition(new vec3(0, 0, z))
  return object
}
export function flex(parent: SceneObject, name: string, width: number, height: number, row = false): FlexLayout {
  const object = child(parent, name)
  const layout = object.createComponent(FlexLayout.getTypeName()) as FlexLayout
  layout.autoDiscoverItemsOnStart = false
  layout.direction = row ? FlexDirection.Row : FlexDirection.Column
  layout.width = width; layout.height = height
  layout.alignItems = FlexAlign.Stretch
  layout.justifyContent = FlexJustify.Start
  layout.rowGap = 0.25; layout.columnGap = 0.5
  return layout
}
export function item(layout: FlexLayout, object: SceneObject, width: number, height: number): void {
  const entry = object.createComponent(FlexItem.getTypeName()) as FlexItem
  entry.overrideWidth = width; entry.overrideHeight = height
  entry.flexShrink = 0
  layout.addItems([entry])
}
export function label(layout: FlexLayout, name: string, text: string, width: number, height: number, fontSize = 39): Text {
  const object = child(layout.getSceneObject(), name, 0.15)
  item(layout, object, width, height)
  const component = object.createComponent("Component.Text") as Text
  component.text = text; component.size = fontSize
  component.depthTest = true
  component.layoutRect = Rect.create(-width / 2, width / 2, -height / 2, height / 2)
  component.horizontalOverflow = HorizontalOverflow.Wrap
  component.verticalOverflow = VerticalOverflow.Shrink
  component.textFill.color = new vec4(0.96, 0.96, 0.96, 1)
  return component
}
export function button(layout: FlexLayout, name: string, text: string, width: number, height: number, trigger: () => void): Button {
  const object = child(layout.getSceneObject(), name, 0.1)
  item(layout, object, width, height)
  const component = object.createComponent(Button.getTypeName()) as Button
  component.setVariant({theme: "System3", shape: "Rectangle", style: "Primary"})
  component.size = new vec3(width, height, 0.5)
  component.initialize()
  addContentToElement(object, {text, textSize: 116})
  component.onTriggerUp.add(trigger)
  return component
}

// Owns guide route motion and the source rig's Idle/Walk clips, plus a target-directed pointing pose.
@component
export class MuseumGuideMotion extends BaseScriptComponent {
  @input @allowUndefined @hint("Imported human guide child, scaled once by scene bootstrap") guideVisual: SceneObject;
  @input @allowUndefined @hint("Source AnimationPlayer; discovered recursively when absent") animationPlayer: AnimationPlayer;
  @input @allowUndefined @hint("Hokusai guide stop, authored relative to its wall mount; rotation faces the visitor") greatWaveStop: SceneObject;
  @input @allowUndefined @hint("Van Gogh guide stop, authored relative to its wall mount; rotation faces the visitor") wheatFieldStop: SceneObject;
  @input @allowUndefined @hint("Ordered intermediate route anchors from Hokusai to Van Gogh, clearing the bench") routeWaypoints: SceneObject[];
  @input @allowUndefined @hint("Dinosaur guide stop beside the skeleton") dinosaurStop: SceneObject;
  @input @allowUndefined @hint("Ordered anchors from Van Gogh through the doorway and around the skeleton") dinosaurRouteWaypoints: SceneObject[];
  private waypoints: vec3[] = [];
  private routeSpeed = 0;
  private arrived: (() => void) | null = null;
  private upperArm: SceneObject | null = null;
  private lowerArm: SceneObject | null = null;
  private savedUpper: quat;
  private savedLower: quat;
  private pointTarget: vec3 | null = null;
  private lastClip = "";
  private currentStop: SceneObject | null = null;
  public moving = false;
  public pointing = false;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.initialize());
    this.createEvent("UpdateEvent").bind(() => this.update());
    this.createEvent("LateUpdateEvent").bind(() => this.applyPointPose());
  }
  private initialize(): void {
    const visit = (object: SceneObject): void => {
      if (!this.animationPlayer) this.animationPlayer = object.getComponent("Component.AnimationPlayer") || undefined;
      if (object.name === "UpperArm.R") this.upperArm = object;
      if (object.name === "LowerArm.R") this.lowerArm = object;
      for (let i=0;i<object.getChildrenCount();i++) visit(object.getChild(i));
    };
    visit(this.guideVisual || this.sceneObject);
    if (this.upperArm) this.savedUpper = this.upperArm.getTransform().getLocalRotation();
    if (this.lowerArm) this.savedLower = this.lowerArm.getTransform().getLocalRotation();
    this.currentStop = this.greatWaveStop || null;
    this.idle();
  }
  public walkToExhibit(id: string, arrived: () => void): void {
    this.cancelWalk(); this.restoreArm();
    this.currentStop = id === "great_wave" ? this.greatWaveStop : id === "wheat_field_with_cypresses" ? this.wheatFieldStop : this.dinosaurStop;
    if (!this.currentStop || !this.greatWaveStop || !this.wheatFieldStop) {
      print("MuseumGuideMotion: author the selected exhibit guide stop before routing.");
      this.idle(); arrived(); return;
    }
    const position = this.getTransform().getWorldPosition();
    const destination = this.currentStop.getTransform().getWorldPosition();
    if (position.distance(destination) < 3) { this.idle(); arrived(); return; }
    const anchors = [this.greatWaveStop, ...(this.routeWaypoints || []), this.wheatFieldStop,
      ...(this.dinosaurStop ? [...(this.dinosaurRouteWaypoints || []), this.dinosaurStop] : [])]
      .filter(anchor => anchor && !isNull(anchor));
    const route = anchors.map(anchor => anchor.getTransform().getWorldPosition());
    const destinationCoordinate = anchors.indexOf(this.currentStop);
    // Project an interrupted walk onto its route so a new selection takes the remaining corridor,
    // rather than cutting a straight line through the bench or retracing the entire route.
    let nearestCoordinate = 0, nearestDistance = Infinity;
    for (let i = 0; i < route.length - 1; i++) {
      const segment = route[i + 1].sub(route[i]);
      const lengthSquared = segment.dot(segment);
      const fraction = lengthSquared > .001 ? Math.max(0, Math.min(1, position.sub(route[i]).dot(segment) / lengthSquared)) : 0;
      const distance = position.distance(route[i].add(segment.uniformScale(fraction)));
      if (distance < nearestDistance) { nearestDistance = distance; nearestCoordinate = i + fraction; }
    }
    this.waypoints = destinationCoordinate < nearestCoordinate
      ? route.filter((_, index) => index < nearestCoordinate - .001 && index >= destinationCoordinate).reverse()
      : route.filter((_, index) => index > nearestCoordinate + .001 && index <= destinationCoordinate);
    if (!this.waypoints.length || this.waypoints[this.waypoints.length - 1].distance(destination) > .1) this.waypoints.push(destination);
    const distance = this.waypoints.reduce((total, point, index) =>
      total + point.distance(index > 0 ? this.waypoints[index - 1] : position), 0);
    const duration = Math.max(1, Math.min(2, distance / 450));
    this.routeSpeed = distance / duration;
    this.arrived = arrived; this.moving = true; this.playClip("Walk");
    print("Museum guide route " + JSON.stringify({exhibitId: id, points: this.waypoints.map(point => ({x: point.x, y: point.y, z: point.z}))}));
  }
  public setVisible(visible: boolean): void {
    if (this.guideVisual) this.guideVisual.enabled = visible;
    else this.getSceneObject().enabled = visible;
  }

  public placeAtMarker(marker: vec3, visitor: vec3): void {
    this.cancelWalk();
    this.restoreArm();
    this.currentStop = null;
    const horizontal = visitor.sub(marker);
    const towardVisitor = new vec3(horizontal.x, 0, horizontal.z).normalize();
    const beside = new vec3(towardVisitor.z, 0, -towardVisitor.x);
    const position = marker.add(beside.uniformScale(70))
      .add(towardVisitor.uniformScale(35)).add(new vec3(0, -135, 0));
    const facing = visitor.sub(position);
    this.getTransform().setWorldPosition(position);
    this.getTransform().setWorldRotation(quat.angleAxis(Math.atan2(facing.x, facing.z), vec3.up()));
    this.setVisible(true);
    this.idle();
  }

  public cancelWalk(): void { this.waypoints = []; this.arrived = null; this.moving = false; }
  public idle(): void {
    this.restoreArm(); this.playClip("Idle");
    // The source faces +Z. Each authored stop supplies the outward-facing wall orientation.
    if (this.currentStop && !isNull(this.currentStop)) this.getTransform().setWorldRotation(this.currentStop.getTransform().getWorldRotation());
  }
  public pointAt(target: vec3): void {
    this.cancelWalk(); this.pointTarget = target; this.pointing = true; this.playClip("Idle");
    const direction = target.sub(this.getTransform().getWorldPosition());
    this.getTransform().setWorldRotation(quat.angleAxis(Math.atan2(direction.x,direction.z), new vec3(0,1,0)));
  }
  private restoreArm(): void {
    this.pointing = false; this.pointTarget = null;
    if (this.upperArm && this.savedUpper) this.upperArm.getTransform().setLocalRotation(this.savedUpper);
    if (this.lowerArm && this.savedLower) this.lowerArm.getTransform().setLocalRotation(this.savedLower);
  }
  private playClip(name: string): void {
    if (!this.animationPlayer || this.lastClip === name) return;
    if (!this.animationPlayer.getClip(name)) return;
    this.animationPlayer.stopAll(); this.animationPlayer.playClip(name); this.lastClip = name;
  }
  private update(): void {
    if (!this.moving || !this.waypoints.length) return;
    const transform = this.getTransform();
    let position = transform.getWorldPosition();
    let remaining = this.routeSpeed * getDeltaTime();
    while (this.waypoints.length) {
      const target = this.waypoints[0];
      const delta = target.sub(position);
      const distance = delta.length;
      if (distance > remaining) {
        transform.setWorldPosition(position.add(delta.uniformScale(remaining / distance)));
        transform.setWorldRotation(quat.angleAxis(Math.atan2(delta.x, delta.z), vec3.up()));
        return;
      }
      position = target;
      remaining -= distance;
      this.waypoints.shift();
    }
    transform.setWorldPosition(position);
    const arrived = this.arrived;
    this.cancelWalk();
    this.idle();
    arrived?.();
  }
  private applyPointPose(): void {
    if (!this.pointing || !this.pointTarget || !this.upperArm) return;
    const arm = this.upperArm.getTransform();
    const direction = this.pointTarget.sub(arm.getWorldPosition()).normalize();
    // In this rig the upper-arm and forearm children extend along their local +Y.
    arm.setWorldRotation(quat.rotationFromTo(new vec3(0,1,0), direction));
    if (this.lowerArm) this.lowerArm.getTransform().setWorldRotation(quat.rotationFromTo(new vec3(0,1,0), direction));
  }
}

import * as THREE from 'three';

// Port of Unity Animation Rigging's DampedTransform constraint.
// The bone keeps its rest offset from `source`, but reaches it with a delay,
// so when the head turns the ears and trunk trail behind and catch up.
const DAMP_FACTOR = 40; // same constant Unity uses to make damping frame-rate independent

const _srcPos = new THREE.Vector3();
const _srcRot = new THREE.Quaternion();
const _srcScale = new THREE.Vector3();
const _tgtMat = new THREE.Matrix4();
const _tgtPos = new THREE.Vector3();
const _tgtRot = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _aimFrom = new THREE.Vector3();
const _aimTo = new THREE.Vector3();
const _fix = new THREE.Quaternion();
const _world = new THREE.Matrix4();
const _parentInv = new THREE.Matrix4();
const _bentPos = new THREE.Vector3();
const _bentRot = new THREE.Quaternion();

export class DampedTransform {
  // bend > 1 exaggerates how far the bone lags behind (1 = exactly like Unity)
  constructor(bone, source, { dampPosition, dampRotation, maintainAim = true, bend = 1 }) {
    this.bone = bone;
    this.source = source;
    this.dampPosition = dampPosition;
    this.dampRotation = dampRotation;
    this.maintainAim = maintainAim;
    this.bend = bend;

    bone.updateWorldMatrix(true, false);
    // Rest offset of the bone relative to its source
    this.localBind = source.matrixWorld.clone().invert().multiply(bone.matrixWorld);
    this.pos = new THREE.Vector3();
    this.rot = new THREE.Quaternion();
    this.scale = new THREE.Vector3();
    bone.matrixWorld.decompose(this.pos, this.rot, this.scale);
  }

  update(dt) {
    const { bone, source } = this;
    source.updateWorldMatrix(false, false);
    source.matrixWorld.decompose(_srcPos, _srcRot, _srcScale);

    // Where the bone would be with no damping
    _tgtMat.multiplyMatrices(source.matrixWorld, this.localBind);
    _tgtMat.decompose(_tgtPos, _tgtRot, _tmpScale);

    const k = DAMP_FACTOR * dt;
    this.pos.lerp(_tgtPos, Math.min(1, (1 - this.dampPosition) * k));
    this.rot.slerp(_tgtRot, Math.min(1, (1 - this.dampRotation) * k));

    // Exaggerate the lag (extrapolate away from the undamped target)
    _bentPos.subVectors(this.pos, _tgtPos).multiplyScalar(this.bend).add(_tgtPos);
    _bentRot.copy(_tgtRot).slerp(this.rot, this.bend);

    let rot = _bentRot;
    if (this.maintainAim) {
      // Turn the bone so it still points from the source to where it lagged to
      _aimFrom.subVectors(_tgtPos, _srcPos).normalize();
      _aimTo.subVectors(_bentPos, _srcPos).normalize();
      _fix.setFromUnitVectors(_aimFrom, _aimTo);
      rot = _fix.multiply(_bentRot);
    }

    // Write back as a local transform
    _world.compose(_bentPos, rot, this.scale);
    _parentInv.copy(bone.parent.matrixWorld).invert();
    _world.premultiply(_parentInv).decompose(bone.position, bone.quaternion, _tmpScale);
    bone.updateMatrixWorld(true);
  }
}

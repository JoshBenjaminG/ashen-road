"""Shared rig helpers for the normal enemies: rotations, two-bone IK, render-to-left-facing frame."""
import math, numpy as np
from px3d import render, finish, to_img, unit

def rz(v, deg):
    """rotate in the xy (side) plane; positive = counter-clockwise (forward vector tips up)"""
    a = math.radians(deg); c, s = math.cos(a), math.sin(a); x, y = v[0], v[1]
    return np.array([x*c - y*s, x*s + y*c, v[2] if len(v) > 2 else 0.])

def ry(v, deg):
    """yaw about the vertical; positive moves +z (near side) toward -x (back)"""
    a = math.radians(deg); c, s = math.cos(a), math.sin(a); x, y, z = v
    return np.array([x*c - z*s, y, x*s + z*c])

def rax(v, axis, deg):
    """Rodrigues rotation of v about axis"""
    k = unit(axis); v = np.asarray(v, float); a = math.radians(deg)
    return v*math.cos(a) + np.cross(k, v)*math.sin(a) + k*np.dot(k, v)*(1-math.cos(a))

WARN = []
def ik(root, tgt, L1, L2, pole, tag=''):
    root = np.asarray(root, float); tgt = np.asarray(tgt, float)
    dv = tgt - root; D = np.linalg.norm(dv)
    if D > L1 + L2 - .05: WARN.append('%s short by %.2f' % (tag, D - (L1 + L2 - .05)))
    L = min(D, L1 + L2 - .05); L = max(L, abs(L1 - L2) + .05); u = dv / max(D, 1e-6)
    pole = np.asarray(pole, float); w = pole - np.dot(pole, u)*u; w = w / max(np.linalg.norm(w), 1e-6)
    along = (L1*L1 - L2*L2 + L*L) / (2*L); ht = math.sqrt(max(0, L1*L1 - along*along))
    return root + u*along + w*ht, root + u*L

def weapon_frame(wa, wy=0., roll=0.):
    """haft direction d and edge direction e. Base: haft along +x, edge facing down (-y).
    roll spins about the haft, wa pitches in the side plane, wy yaws about vertical."""
    d0 = np.array([1., 0, 0]); e0 = np.array([0., -1, 0])
    e0 = rax(e0, d0, roll)
    d = ry(rz(d0, wa), wy); e = ry(rz(e0, wa), wy)
    return unit(d), unit(e)

def frame(model, W, H, anchor, yaw=20, pitch=13, inner=2.8, scale=None):
    """model built facing +x; render with mirrored light and flip so it faces LEFT.
    anchor = (ax, ay) in the FINAL (flipped) image."""
    R = render(model, W, H, (W - anchor[0], anchor[1]), mirror=True, yaw=yaw, pitch=pitch, scale=scale)
    return to_img(*finish(R, mirror=True, inner=inner), flip=True)

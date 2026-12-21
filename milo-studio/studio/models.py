"""Pydantic models for episode definitions. JSON Schema is generated from these."""
from __future__ import annotations
from typing import Any, Literal, Optional, Union
from pydantic import BaseModel, ConfigDict, Field

class _M(BaseModel):
    model_config = ConfigDict(extra="forbid")

class VoiceCfg(_M):
    voice_id: Optional[str] = None
    model_id: str = "eleven_multilingual_v2"
    stability: float = 0.55
    similarity_boost: float = 0.75
    style: float = 0.35
    speed: float = 1.0
    direction: str = ""

class NarrationLine(_M):
    id: str
    scene: str
    text: str
    pause_after: float = 0.4

class NarrationScript(_M):
    version: int = 1
    episode: str
    language: str = "en"
    note: str = ""
    draft_completion: list[str] = []
    voice: VoiceCfg = VoiceCfg()
    lines: list[NarrationLine]

class Cast(_M):
    character: str
    outfit: str = "default"
    anchor: Optional[str] = None
    offset: list[float] = [0, 0, 0]
    yaw: float = 0
    wet: float = 0.0

class Prop(_M):
    id: str
    type: str
    owner: str = "world:center"   # "character:marker" | "world:anchor"

class Event(_M):
    at: float = 0.0               # fraction of scene duration (0..1)
    dur: float = 0.1
    sync: Optional[dict[str, Any]] = None  # {"line": "n05", "word": 2, "offset": 0.0} overrides `at`

class Expression(Event):
    character: str
    expression: str
    intensity: float = 0.8

class Action(Event):
    character: str
    action: str
    params: dict[str, Any] = {}

class StateChange(_M):
    type: Literal["transfer", "consume"] = "transfer"
    object: str
    at: float = 0.0
    sync: Optional[dict[str, Any]] = None
    # "world:anchor" | "char:marker"; "from" is a python keyword -> alias
    from_: str = Field(alias="from")
    to: str = ""
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

class CameraKey(_M):
    shot: str
    at: float = 0.0
    target: str
    move: str = "static"
    azimuth: float = 20.0
    elevation: float = 4.0
    focal: Optional[float] = None
    amount: float = 1.0

class Sfx(_M):
    at: float
    name: str
    gain: float = 1.0

class Overlay(_M):
    text: str
    at: float
    dur: float
    style: str = "hook"

class Weather(_M):
    rain: float = 0.0
    wind: float = 0.0
    mist: float = 0.0

class Scene(_M):
    id: str
    title: str
    environment: str
    lighting: list[str]
    lighting_params: dict[str, Any] = {}
    lighting_blend: Optional[dict[str, Any]] = None
    weather: Weather = Weather()
    duration_hint: float = 7.0
    music: str = "sad_piano"
    continuity: Literal["continue", "reset", "time_jump"] = "continue"
    transition_out: str = "cut"
    echo: Optional[str] = None
    cast: list[Cast]
    props: list[Prop] = []
    state_changes: list[StateChange] = []
    expressions: list[Expression] = []
    actions: list[Action] = []
    camera: list[CameraKey]
    sfx: list[Sfx] = []
    overlays: list[Overlay] = []

class OutputCfg(_M):
    width: int = 1080
    height: int = 1920
    fps: int = 30
    target_seconds: float = 70
    min_seconds: float = 65
    max_seconds: float = 75

class Episode(_M):
    id: str
    series: str
    title: str
    logline: str = ""
    themes: list[str] = []
    output: OutputCfg = OutputCfg()
    narration_file: str
    scenes: list[Scene]

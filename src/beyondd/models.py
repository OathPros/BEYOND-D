from dataclasses import dataclass, field, asdict
from typing import List, Dict


@dataclass
class Section:
    id: str
    title: str
    level: int
    order: int
    chapter_id: str
    blocks: List[str] = field(default_factory=list)


@dataclass
class Chapter:
    id: str
    title: str
    order: int
    sections: List[Section] = field(default_factory=list)


@dataclass
class Adventure:
    id: str
    title: str
    chapters: List[Chapter]
    entities: Dict[str, str]

    def to_dict(self):
        return asdict(self)

// ------------------------ SETTINGS ------------------------

const SHAPE_SIZE = 0.3;  // how big the shape is
const SHAPE_RAISE = 0.2; // how far above the middle of the canvas the shape is

const TANK_GAP = 0.4;    // space between shape and tank
const TANK_WIDTH = 1.6;  // width  of tank
const TANK_HEIGHT = 1.2; // height of tank
const TANK_FULL = 0.85;  // fraction of tank filled with liquid
const TANK_MARGIN = 12;  // least space below the tank

const LIQUID_DEFAULT = "#ff0000"; // default color of liquid

const AREA_DEFAULT = 0.4; // a at the start

const DOUBLE_TAP_TIME = 300; // longest time between two presses on the shape to bite it
const DRAG_DECIDE = 6;       // pixels a drag moves before choosing whether it dips or turns
const DIP_ANGLE = 30;        // drags within this many degrees of the down direction dip
const DIP_RISE_TIME = 250;   // time shape takes to rise out of the tank when let go

const UNDO_LIMIT = 100; // most steps that can be undone

const DESIGNER_DOT = 0.04; // radius of points in the designer
const DESIGNER_GRID = 0.2; // size of the designer's grid squares

// ------------------------ PAGE ------------------------

const SVG_NS = "http://www.w3.org/2000/svg";

const STORAGE_KEY = "dip_and_bite_intro_seen"; // key for the intro
const AREA_KEY    = "dip_and_bite_area";       // key for a
const BEST_KEY    = "dip_and_bite_best";       // key for the best a of each shape
const CUSTOM_KEY  = "dip_and_bite_custom";     // key for shapes made in the designer
const LIQUID_KEY  = "dip_and_bite_liquid";     // key for the liquid color
const SNAP_KEY    = "dip_and_bite_snap_angle"; // key for snap rotation

const canvas       = document.getElementById("canvas");
const shapeButtons = document.getElementById("shape-buttons");
const undoButton   = document.getElementById("undo");
const redoButton   = document.getElementById("redo");
const snapInput    = document.getElementById("snap");
const liquidInput  = document.getElementById("liquid");
const areaSlider   = document.getElementById("area-slider");
const areaInput    = document.getElementById("area-input");
const areaBest     = document.getElementById("area-best");
const newShape     = document.getElementById("new-shape");
const designer     = document.getElementById("designer");
const addShape     = document.getElementById("add-shape");
const pointFields  = document.getElementById("point-fields");
const pointX       = document.getElementById("point-x");
const pointY       = document.getElementById("point-y");

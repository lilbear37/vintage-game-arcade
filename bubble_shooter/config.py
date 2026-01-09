import math

# Window settings
SCREEN_WIDTH = 800
SCREEN_HEIGHT = 600
FPS = 60

# Colors
WHITE = (255, 255, 255)
BLACK = (0, 0, 0)
GRAY = (50, 50, 50)
RED = (255, 50, 50)
GREEN = (50, 255, 50)
BLUE = (50, 50, 255)
YELLOW = (255, 255, 50)
PURPLE = (200, 50, 200)
CYAN = (50, 255, 255)
ORANGE = (255, 165, 0)

BUBBLE_COLORS = [RED, GREEN, BLUE, YELLOW, PURPLE, CYAN]

# Grid settings
BUBBLE_RADIUS = 20
BUBBLE_DIAMETER = BUBBLE_RADIUS * 2
GRID_COLS = 15  # Number of bubbles horizontally
GRID_ROWS = 20  # Max rows to display

# Hex layout logic
# Horizontal distance between centers = diameter
# Vertical distance between rows = diameter * sin(60deg)
ROW_HEIGHT = int(BUBBLE_DIAMETER * math.sin(math.radians(60)))
COL_WIDTH = BUBBLE_DIAMETER

# Offsets to center the board
GRID_START_X = (SCREEN_WIDTH - (GRID_COLS * COL_WIDTH)) // 2 + BUBBLE_RADIUS
GRID_START_Y = 50

# Game Logic
BUBBLE_SPEED = 15
MATCH_COUNT = 3  # Min connected bubbles to clear
DANGER_LINE_Y = SCREEN_HEIGHT - 100
POINTS_PER_POP = 10
POINTS_PER_DROP = 20

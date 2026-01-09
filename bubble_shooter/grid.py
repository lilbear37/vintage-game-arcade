import math
import random
from .config import *

class Grid:
    def __init__(self):
        self.rows = GRID_ROWS
        self.cols = GRID_COLS
        self.grid = [[None for _ in range(self.cols)] for _ in range(self.rows)]
        self.visual_bubbles = [] # List of tuples (x, y, color, radius_anim) for floating bubbles logic if needed, 
                                 # but mainly we store color in grid[r][c]
    
    def initialize_level(self, rows=5):
        """Fill the top 'rows' with random bubbles."""
        for r in range(rows):
            for c in range(self.cols):
                # Check for offset logic if we want to skip last col on odd/even rows?
                # Standard Bubble Shooter: 
                # Row 0: 0..N-1
                # Row 1: 0..N-2 (or same count, just offset)
                # Let's keep count constant but handle valid indices in neighbor logic.
                self.grid[r][c] = random.choice(BUBBLE_COLORS)

    def get_coords(self, row, col):
        """Convert grid (row, col) to screen (x, y)."""
        x = GRID_START_X + col * COL_WIDTH
        y = GRID_START_Y + row * ROW_HEIGHT
        
        # Offset every other row
        if row % 2 == 1:
            x += COL_WIDTH // 2
            
        return int(x), int(y)

    def get_grid_pos(self, x, y):
        """Approximates the nearest grid cell for a given screen position."""
        # This is a rough check, usually we snap the bubble when it hits something.
        # Inverse of get_coords is tricky due to hex. 
        # Easier to check distance to all potential neighbors when collision happens.
        
        # Simple estimation:
        grid_y = (y - GRID_START_Y) / ROW_HEIGHT
        r = int(round(grid_y))
        
        # refinement based on x
        curr_x_offset = 0
        if r % 2 == 1:
            curr_x_offset = COL_WIDTH / 2
            
        grid_x = (x - GRID_START_X - curr_x_offset) / COL_WIDTH
        c = int(round(grid_x))
        
        return r, c

    def is_valid_pos(self, r, c):
        return 0 <= r < self.rows and 0 <= c < self.cols

    def get_neighbors(self, r, c):
        """Return valid neighbors for a hex grid."""
        # Even rows (0, 2...) align with: (r, c-1), (r, c+1), (r-1, c-1), (r-1, c), (r+1, c-1), (r+1, c)
        # Odd rows (1, 3...) align with:  (r, c-1), (r, c+1), (r-1, c), (r-1, c+1), (r+1, c), (r+1, c+1)
        
        offsets_even = [
            (0, -1), (0, 1), 
            (-1, -1), (-1, 0),
            (1, -1), (1, 0)
        ]
        offsets_odd = [
            (0, -1), (0, 1),
            (-1, 0), (-1, 1),
            (1, 0), (1, 1)
        ]
        
        offsets = offsets_odd if r % 2 == 1 else offsets_even
        neighbors = []
        for dr, dc in offsets:
            nr, nc = r + dr, c + dc
            if self.is_valid_pos(nr, nc):
                neighbors.append((nr, nc))
        return neighbors

    def add_bubble(self, r, c, color):
        if self.is_valid_pos(r, c):
            self.grid[r][c] = color
            return True
        return False

    def remove_bubble(self, r, c):
        if self.is_valid_pos(r, c):
            self.grid[r][c] = None

    def find_matches(self, r, c, color):
        """Find connected bubbles of the same color."""
        queue = [(r, c)]
        visited = set()
        visited.add((r, c))
        matches = [(r, c)]
        
        idx = 0
        while idx < len(queue):
            curr_r, curr_c = queue[idx]
            idx += 1
            
            for nr, nc in self.get_neighbors(curr_r, curr_c):
                if (nr, nc) not in visited:
                    if self.grid[nr][nc] == color:
                        visited.add((nr, nc))
                        queue.append((nr, nc))
                        matches.append((nr, nc))
        return matches

    def find_floating_clusters(self):
        """Return list of (r,c) that are NOT connected to the top (row 0)."""
        visited = set()
        queue = []
        
        # Add all bubbles in top row
        for c in range(self.cols):
            if self.grid[0][c] is not None:
                queue.append((0, c))
                visited.add((0, c))
        
        # BFS to find all anchored bubbles
        idx = 0
        while idx < len(queue):
            r, c = queue[idx]
            idx += 1
            
            for nr, nc in self.get_neighbors(r, c):
                if self.grid[nr][nc] is not None and (nr, nc) not in visited:
                    visited.add((nr, nc))
                    queue.append((nr, nc))
        
        # Any non-empty cell not in visited is floating
        floating = []
        for r in range(self.rows):
            for c in range(self.cols):
                if self.grid[r][c] is not None and (r, c) not in visited:
                    floating.append((r, c))
        
        return floating

    def is_empty(self):
        for r in range(self.rows):
            for c in range(self.cols):
                if self.grid[r][c] is not None:
                    return False
        return True

    def check_loss(self):
        """Check if any bubble is below the danger line."""
        # Danger line is row index which corresponds to y > DANGER_LINE_Y
        # We can just check the max row index that has a bubble
        
        # We can calculate the max row index allowed
        # y = GRID_START_Y + row * ROW_HEIGHT < DANGER_LINE_Y
        # row * ROW_HEIGHT < DANGER_LINE_Y - GRID_START_Y
        
        # safer to just iterate from bottom up
        for r in range(self.rows - 1, -1, -1):
             y = GRID_START_Y + r * ROW_HEIGHT
             # Center + Radius > Danger Line? 
             if y + BUBBLE_RADIUS > DANGER_LINE_Y:
                 # Check if any bubble in this row
                 for c in range(self.cols):
                     if self.grid[r][c] is not None:
                         return True
        return False

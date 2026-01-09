import unittest
import math
from bubble_shooter.grid import Grid
from bubble_shooter.config import *

class TestBubbleShooter(unittest.TestCase):
    def setUp(self):
        self.grid = Grid()
        # Clear grid for testing
        self.grid.grid = [[None for _ in range(GRID_COLS)] for _ in range(GRID_ROWS)]

    def test_neighbor_offsets(self):
        """Verify neighbor logic for even vs odd rows."""
        # Row 0 (Even): (0,0) neighbors
        # neighbors of (0,0) should include (0,1), (1,0) (offset dependent)
        n00 = self.grid.get_neighbors(0, 0)
        self.assertIn((0, 1), n00)
        self.assertIn((1, 0), n00) # (1,0) is below (0,0) in even row layout (staggered)
        
        # Row 1 (Odd): (1,0) neighbors
        n10 = self.grid.get_neighbors(1, 0)
        self.assertIn((0, 0), n10)
        self.assertIn((1, 1), n10)

    def test_match_finding(self):
        """Verify match finding algorithm."""
        # Setup a block of 3 RED bubbles
        self.grid.add_bubble(0, 0, RED)
        self.grid.add_bubble(0, 1, RED)
        self.grid.add_bubble(1, 0, RED) # Connects to both?
        
        matches = self.grid.find_matches(0, 0, RED)
        self.assertEqual(len(matches), 3)
        
        # Add a different color
        self.grid.add_bubble(0, 2, BLUE)
        matches_blue = self.grid.find_matches(0, 2, BLUE)
        self.assertEqual(len(matches_blue), 1)

    def test_floating_cluster(self):
        """Verify floating cluster detection."""
        # Row 0 is anchor.
        self.grid.add_bubble(0, 0, RED)
        self.grid.add_bubble(1, 0, RED) # Connected to 0,0
        
        # Floating bubble at 3,3 (not connected to top)
        self.grid.add_bubble(3, 3, GREEN)
        
        floating = self.grid.find_floating_clusters()
        self.assertEqual(len(floating), 1)
        self.assertIn((3, 3), floating)
        
        # Connect 3,3 to top via chain
        # (3,3) -> (2,3) -> (1,3) -> (0,3)
        self.grid.add_bubble(2, 3, GREEN)
        self.grid.add_bubble(1, 3, GREEN) # odd row
        self.grid.add_bubble(0, 3, GREEN)
        self.grid.add_bubble(0, 4, GREEN) # neighbor of 0,3?
        
        # Re-check
        # Note: neighbors logic needs to be precise. 
        # (1,3) neighbors include (0,3) and (0,4) depending on even/odd
        # Just ensure path exists.
        floating = self.grid.find_floating_clusters()
        # If successfully connected, floating should be empty
        self.assertEqual(len(floating), 0)

    def test_grid_coords_conversion(self):
        """Test coordinate conversion sanity."""
        r, c = 0, 0
        x, y = self.grid.get_coords(r, c)
        r2, c2 = self.grid.get_grid_pos(x, y)
        self.assertEqual((r, c), (r2, c2))

if __name__ == '__main__':
    unittest.main()

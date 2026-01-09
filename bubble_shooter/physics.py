import math
from .config import *

class Bubble:
    def __init__(self, x, y, color):
        self.x = x
        self.y = y
        self.color = color
        self.dx = 0
        self.dy = 0
        self.radius = BUBBLE_RADIUS
        self.rect = None # Could be useful for simple AABB, but we circle
        
    def shoot(self, target_x, target_y):
        angle = math.atan2(target_y - self.y, target_x - self.x)
        self.dx = math.cos(angle) * BUBBLE_SPEED
        self.dy = math.sin(angle) * BUBBLE_SPEED
        
    def move(self):
        self.x += self.dx
        self.y += self.dy
        
        # Wall bouncing
        # Bounce off Left
        if self.x - self.radius < 0:
            self.x = self.radius # Reset position
            self.dx *= -1
            
        # Bounce off Right
        if self.x + self.radius > SCREEN_WIDTH:
            self.x = SCREEN_WIDTH - self.radius
            self.dx *= -1
            
    def get_rect(self):
        # Used for approximate rect collision if needed, or blitting
        return (int(self.x - self.radius), int(self.y - self.radius), 
                self.radius * 2, self.radius * 2)

    def collides_with(self, other_bubble):
        dist = math.hypot(self.x - other_bubble[0], self.y - other_bubble[1])
        # Using [0] [1] assuming other_bubble is (x, y) tuple or object.
        # If passed an object:
        if hasattr(other_bubble, 'x'):
            dist = math.hypot(self.x - other_bubble.x, self.y - other_bubble.y)
        return dist < (self.radius * 2)

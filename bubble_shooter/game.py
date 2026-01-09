import pygame
import random
import math
from .config import *
from .grid import Grid
from .physics import Bubble

class Game:
    def __init__(self):
        self.grid = Grid()
        self.grid.initialize_level()
        
        self.shooter_pos = (SCREEN_WIDTH // 2, SCREEN_HEIGHT - 50)
        self.current_bubble = self.get_new_bubble()
        self.next_bubble = self.get_new_bubble()
        self.next_bubble.x, self.next_bubble.y = self.shooter_pos[0] + 100, self.shooter_pos[1]
        
        self.active_bubble = None # The moving bubble
        
        self.score = 0
        self.game_over = False
        self.won = False
        
        self.falling_bubbles = [] # List of bubbles falling (anim)
        
    def get_new_bubble(self):
        color = random.choice(BUBBLE_COLORS)
        return Bubble(self.shooter_pos[0], self.shooter_pos[1], color)

    def fire_bubble(self, target_pos):
        if self.active_bubble is None and not self.game_over:
            self.active_bubble = self.current_bubble
            self.active_bubble.shoot(target_pos[0], target_pos[1])
            self.current_bubble = self.next_bubble
            self.current_bubble.x, self.current_bubble.y = self.shooter_pos
            self.next_bubble = self.get_new_bubble()
            self.next_bubble.x, self.next_bubble.y = self.shooter_pos[0] + 100, self.shooter_pos[1]

    def update(self):
        if self.game_over:
            return

        # Update falling bubbles
        for fb in self.falling_bubbles[:]:
            fb['y'] += fb['vy']
            fb['vy'] += 1 # Gravity
            if fb['y'] > SCREEN_HEIGHT:
                self.falling_bubbles.remove(fb)

        # Update active bubble
        if self.active_bubble:
            self.active_bubble.move()
            
            # Check collisions with top wall
            if self.active_bubble.y - self.active_bubble.radius <= GRID_START_Y - ROW_HEIGHT//2:
                self.snap_bubble()
                return

            # Check collisions with other bubbles
            # Optimization: only check nearby bubbles? 
            # For now, iterate all valid grid positions
            r_approx, c_approx = self.grid.get_grid_pos(self.active_bubble.x, self.active_bubble.y)
            
            neighbors = self.grid.get_neighbors(r_approx, c_approx)
            # Also check the cell itself if it's occupied (shouldn't be, but maybe high speed)
            neighbors.append((r_approx, c_approx))
            
            collision_found = False
            for r, c in neighbors:
                if self.grid.is_valid_pos(r, c) and self.grid.grid[r][c] is not None:
                    # Get exact coords of that bubble
                    bx, by = self.grid.get_coords(r, c)
                    if self.active_bubble.collides_with((bx, by)):
                        collision_found = True
                        break
            
            if collision_found:
                self.snap_bubble()

    def snap_bubble(self):
        # Find best grid spot
        r, c = self.grid.get_grid_pos(self.active_bubble.x, self.active_bubble.y)
        
        # If occupied, find nearest empty neighbor?
        if self.grid.is_valid_pos(r, c) and self.grid.grid[r][c] is not None:
            # This is a simple fallback, real snapping is more complex (raycast intersection), but this is "arcade" style
            # Try to find an open neighbor closest to the incoming vector?
            # Or just brute force nearest empty neighbor
            best_dist = 9999
            best_rc = None
            neighbors = self.grid.get_neighbors(r, c)
            for nr, nc in neighbors:
                if self.grid.is_valid_pos(nr, nc) and self.grid.grid[nr][nc] is None:
                    nx, ny = self.grid.get_coords(nr, nc)
                    d = math.hypot(self.active_bubble.x - nx, self.active_bubble.y - ny)
                    if d < best_dist:
                        best_dist = d
                        best_rc = (nr, nc)
            
            if best_rc:
                r, c = best_rc
        
        if self.grid.add_bubble(r, c, self.active_bubble.color):
            # 1. Check Matches
            matches = self.grid.find_matches(r, c, self.active_bubble.color)
            if len(matches) >= MATCH_COUNT:
                for mr, mc in matches:
                    self.score += POINTS_PER_POP
                    # Add visual effect
                    mx, my = self.grid.get_coords(mr, mc)
                    # self.falling_bubbles.append... (maybe pop animation?)
                    self.grid.remove_bubble(mr, mc)
                
                # 2. Check Floating Clusters
                floating = self.grid.find_floating_clusters()
                if floating:
                    for fr, fc in floating:
                        color = self.grid.grid[fr][fc]
                        fx, fy = self.grid.get_coords(fr, fc)
                        self.falling_bubbles.append({
                            'x': fx, 'y': fy, 'color': color, 'vy': -5 + random.random() * 5
                        })
                        self.score += POINTS_PER_DROP
                        self.grid.remove_bubble(fr, fc)

            # Check Win/Loss
            if self.grid.is_empty():
                self.won = True
                self.game_over = True
            elif self.grid.check_loss():
                self.game_over = True
                
        self.active_bubble = None

    def draw(self, surface):
        surface.fill(BLACK)
        
        # Draw danger line
        pygame.draw.line(surface, RED, (0, DANGER_LINE_Y), (SCREEN_WIDTH, DANGER_LINE_Y), 2)
        
        # Draw grid
        for r in range(self.grid.rows):
            for c in range(self.grid.cols):
                color = self.grid.grid[r][c]
                if color:
                    x, y = self.grid.get_coords(r, c)
                    pygame.draw.circle(surface, color, (x, y), BUBBLE_RADIUS)
                    # Shine effect
                    pygame.draw.circle(surface, WHITE, (x - 7, y - 7), 5)

        # Draw falling bubbles
        for fb in self.falling_bubbles:
            pygame.draw.circle(surface, fb['color'], (int(fb['x']), int(fb['y'])), BUBBLE_RADIUS)

        # Draw shooter (arrow?)
        mouse_pos = pygame.mouse.get_pos()
        angle = math.atan2(mouse_pos[1] - self.shooter_pos[1], mouse_pos[0] - self.shooter_pos[0])
        end_x = self.shooter_pos[0] + math.cos(angle) * 50
        end_y = self.shooter_pos[1] + math.sin(angle) * 50
        pygame.draw.line(surface, WHITE, self.shooter_pos, (end_x, end_y), 3)

        # Draw current bubble
        if self.current_bubble:
            pygame.draw.circle(surface, self.current_bubble.color, self.shooter_pos, BUBBLE_RADIUS)
        
        # Draw active bubble
        if self.active_bubble:
            pygame.draw.circle(surface, self.active_bubble.color, (int(self.active_bubble.x), int(self.active_bubble.y)), BUBBLE_RADIUS)
            
        # Draw next bubble preview
        if self.next_bubble:
            pygame.draw.circle(surface, self.next_bubble.color, (int(self.next_bubble.x), int(self.next_bubble.y)), BUBBLE_RADIUS)
            font = pygame.font.SysFont("Arial", 16)
            text = font.render("NEXT", True, WHITE)
            surface.blit(text, (self.next_bubble.x - 20, self.next_bubble.y + 25))

        # UI
        font = pygame.font.SysFont("Arial", 24)
        score_text = font.render(f"Score: {self.score}", True, WHITE)
        surface.blit(score_text, (10, 550))
        
        if self.game_over:
            msg = "YOU WIN!" if self.won else "GAME OVER"
            color = GREEN if self.won else RED
            big_font = pygame.font.SysFont("Arial", 64)
            end_text = big_font.render(msg, True, color)
            text_rect = end_text.get_rect(center=(SCREEN_WIDTH/2, SCREEN_HEIGHT/2))
            surface.blit(end_text, text_rect)
            
            restart_text = font.render("Press R to Restart", True, WHITE)
            restart_rect = restart_text.get_rect(center=(SCREEN_WIDTH/2, SCREEN_HEIGHT/2 + 50))
            surface.blit(restart_text, restart_rect)

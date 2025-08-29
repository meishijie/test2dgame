# Phaser Survival Game Plan (Swarm + Bullet Hell)

This document outlines the structure and performance optimizations for the Phaser survival game built in this repo.

## Goals
- Survive waves of enemies (swarms) while dodging bullet patterns
- Handle hundreds of entities with smooth performance
- Use object pooling and efficient collision checks; keep GC pressure low

## Tech Stack
- Phaser 3 (via CDN)
- Vanilla HTML/CSS/JS modules

## Project Structure
- index.html — page scaffold and Phaser bootstrap
- styles.css — minimal styling
- src/main.js — Phaser config and boot
- src/scenes/GameScene.js — main scene logic
- src/entities/Player.js — player logic (movement, shooting)
- src/entities/Enemy.js — enemy actor (AI and bullet firing)
- src/systems/EnemyManager.js — wave spawning and lifecycle management
- src/systems/BulletPool.js — highly-reused projectile pool
- src/utils/ObjectPool.js — generic pool utility
- src/utils/SpatialHashGrid.js — broad-phase collision acceleration

## Rendering & Placeholders
- Procedurally generated textures using Graphics and generateTexture (player square, enemy square, bullet dot)
- Images are batched by WebGL; minimal state changes and minimal draw calls
- Blend mode ADD for bullets for legibility; otherwise default

## Input & Gameplay
- WASD/Arrow keys to move
- Hold mouse button or SPACE to fire towards cursor
- Enemies: chaser, shooter (spread), tank (radial bursts)
- Score + survival time, simple game over + click to restart

## Performance Techniques
1. Object Pooling
   - Generic ObjectPool used to allocate Enemies and Bullets upfront and reuse
   - No frequent new allocations in update loop; entities toggled active/visible
2. Spatial Hash Grid (Broad-Phase)
   - SpatialHashGrid partitions space by 64px cells
   - Player bullets only check collisions against nearby enemies instead of all
3. Manual Circles vs Arcade Physics
   - We avoid physics body creation and overlaps; manual AABB/circle checks keep overhead low
   - dt-capped at 0.05s to avoid large time steps after tab switching
4. Batching-Friendly Sprites
   - Use generated textures and Images; avoid dynamic Graphics redraw per frame
   - Minimal use of tinting and ADD blend for bullets
5. Array Compaction
   - Occasionally compact active arrays to keep iteration lean
6. Resize-aware Bounds
   - Bullet pool holds a rectangle bounds to cheaply cull off-screen bullets
7. Memory Hygiene
   - Reuse vectors and avoid closures/allocations inside tight loops

## Possible Future Optimizations
- Use OffscreenCanvas or Web Workers for pathfinding or pattern generation
- More advanced partitioning (QuadTree) if swarm sizes exceed several thousands
- GPU-based particle/bullet systems using custom shaders if needed
- Enemy formations and scripted waves

## Run Instructions
- Open index.html in a modern browser (Chrome/Edge/Safari)
- No additional build step is required



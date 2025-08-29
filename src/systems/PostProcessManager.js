// src/systems/PostProcessManager.js
// 统一管理所有后处理效果的启用/禁用和配置

export default class PostProcessManager {
  constructor(scene) {
    this.scene = scene;
    this.effects = new Map(); // 存储已注册的效果
    this.activeEffects = new Set(); // 存储当前激活的效果
    
    // 注册内置效果
    this.registerEffect('crt', {
      enable: () => this.enableCRT(),
      disable: () => this.disableCRT()
    });
    
    // 可以根据需要添加更多效果
    // this.registerEffect('bloom', { ... });
    // this.registerEffect('glow', { ... });
  }

  // 注册一个新的后处理效果
  registerEffect(name, effect) {
    this.effects.set(name, effect);
  }

  // 启用指定的后处理效果
  enableEffect(name) {
    const effect = this.effects.get(name);
    if (effect && !this.activeEffects.has(name)) {
      effect.enable();
      this.activeEffects.add(name);
      console.log(`Post-process effect '${name}' enabled`);
    }
  }

  // 禁用指定的后处理效果
  disableEffect(name) {
    const effect = this.effects.get(name);
    if (effect && this.activeEffects.has(name)) {
      effect.disable();
      this.activeEffects.delete(name);
      console.log(`Post-process effect '${name}' disabled`);
    }
  }

  // 切换效果的启用状态
  toggleEffect(name) {
    if (this.activeEffects.has(name)) {
      this.disableEffect(name);
    } else {
      this.enableEffect(name);
    }
  }

  // 启用CRT效果
  enableCRT() {
    const cam = this.scene.cameras.main;
    
    // 设置缩放和旋转以增强复古感
    cam.setZoom(0.85);
    cam.setRotation(0.002);
    
    // 创建CRT覆盖层（扫描线、绿屏色调等）
    if (!this.crtOverlay) {
      this.crtOverlay = this.scene.add.graphics().setDepth(300).setScrollFactor(0);
      
      // 绿色色调覆盖
      this.crtOverlay.fillStyle(0x00ff44, 0.08);
      this.crtOverlay.fillRect(0, 0, this.scene.scale.width, this.scene.scale.height);
      
      // 扫描线
      for (let y = 0; y < this.scene.scale.height; y += 3) {
        this.crtOverlay.fillStyle(0x000000, 0.25);
        this.crtOverlay.fillRect(0, y, this.scene.scale.width, 1);
      }
      
      // CRT管效果的垂直线
      for (let x = 0; x < this.scene.scale.width; x += 2) {
        this.crtOverlay.fillStyle(0x004400, 0.15);
        this.crtOverlay.fillRect(x, 0, 1, this.scene.scale.height);
      }
      
      // 边缘晕影
      const vignetteSize = 120;
      const maxStrength = 0.3;
      
      for (let y = 0; y < this.scene.scale.height; y += 2) {
        for (let x = 0; x < this.scene.scale.width; x += 2) {
          const edgeDistX = Math.min(x, this.scene.scale.width - x);
          const edgeDistY = Math.min(y, this.scene.scale.height - y);
          const edgeDistance = Math.min(edgeDistX, edgeDistY);
          
          if (edgeDistance < vignetteSize) {
            const t = edgeDistance / vignetteSize;
            const smoothT = t * t * (3 - 2 * t);
            const alpha = maxStrength * (1 - smoothT);
            
            if (alpha > 0.01) {
              this.crtOverlay.fillStyle(0x000000, alpha);
              this.crtOverlay.fillRect(x, y, 2, 2);
            }
          }
        }
      }
    }
    
    this.crtOverlay.setVisible(true);
    
    // 启动CRT闪烁动画
    this.startCRTFlicker();
    
    // 显示启用提示
    if (this.scene.popups) {
      this.scene.popups.spawn(this.scene.scale.width/2, 50, 'CRT ON', '#00ff00');
    }
  }

  // 禁用CRT效果
  disableCRT() {
    const cam = this.scene.cameras.main;
    
    // 重置相机设置
    cam.setZoom(1.0);
    cam.setRotation(0);
    
    // 隐藏覆盖层
    if (this.crtOverlay) {
      this.crtOverlay.setVisible(false);
    }
    
    // 停止闪烁动画
    this.stopCRTFlicker();
    
    // 显示禁用提示
    if (this.scene.popups) {
      this.scene.popups.spawn(this.scene.scale.width/2, 50, 'CRT OFF', '#ff6666');
    }
  }

  // 启动CRT闪烁动画
  startCRTFlicker() {
    if (this.crtFlickerTimer) return; // 已经在运行

    this.crtFlickerTimer = this.scene.time.addEvent({
      delay: 100 + Math.random() * 200,
      callback: () => {
        if (this.activeEffects.has('crt') && this.crtOverlay) {
          const cam = this.scene.cameras.main;

          // 亮度闪烁
          if (Math.random() < 0.3) {
            cam.setAlpha(0.9 + Math.random() * 0.1);
            this.scene.time.delayedCall(50, () => cam.setAlpha(1));
          }

          // 缩放抖动
          if (Math.random() < 0.2) {
            const jitter = 0.85 + Math.random() * 0.02;
            cam.setZoom(jitter);
            this.scene.time.delayedCall(30, () => cam.setZoom(0.85));
          }

          // 水平线失真
          if (Math.random() < 0.1) {
            const distortY = Math.random() * this.scene.scale.height;
            const distortLine = this.scene.add.graphics().setDepth(301).setScrollFactor(0);
            distortLine.fillStyle(0xffffff, 0.3);
            distortLine.fillRect(0, distortY, this.scene.scale.width, 2);
            this.scene.time.delayedCall(100, () => distortLine.destroy());
          }
        }
      },
      loop: true
    });
  }

  // 停止CRT闪烁动画
  stopCRTFlicker() {
    if (this.crtFlickerTimer) {
      this.crtFlickerTimer.destroy();
      this.crtFlickerTimer = null;
    }
    // 重置相机透明度
    this.scene.cameras.main.setAlpha(1);
  }

  // 清理资源
  destroy() {
    this.stopCRTFlicker();
    if (this.crtOverlay) {
      this.crtOverlay.destroy();
      this.crtOverlay = null;
    }
  }
}
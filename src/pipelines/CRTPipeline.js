// src/pipelines/CRTPipeline.js
import FRAGMENT_SHADER from './CRTShader.js';

export default class CRTPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
    constructor(game) {
        super({
            game: game,
            name: 'CRTPipeline',
            fragShader: FRAGMENT_SHADER
        });
    }

    onPreRender() {
        // 在每一帧渲染前，将时间和屏幕尺寸等变量(uniforms)传递给着色器
        this.set1f('uTime', this.game.loop.time * 0.001);
        this.set2f('uResolution', this.renderer.width, this.renderer.height);
    }
}

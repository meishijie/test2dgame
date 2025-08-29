export default class Banner {
  constructor(scene) {
    this.scene = scene;
    this.text = scene.add.text(scene.scale.width/2, -40, '', { fontFamily:'monospace', fontSize:'24px', color:'#fff'}).setDepth(200).setOrigin(0.5);
    scene.scale.on('resize', (sz)=> this.text.setPosition(sz.width/2, -40));
  }
  show(msg='PHASE') {
    this.text.setText(msg).setY(-40).setAlpha(1).setVisible(true);
    this.scene.tweens.add({ targets: this.text, y: 40, duration: 250, ease:'Cubic.Out', yoyo:false,
      onComplete: ()=> {
        this.scene.time.delayedCall(900, ()=>{
          this.scene.tweens.add({ targets: this.text, alpha:0, y:-20, duration: 250, onComplete: ()=> this.text.setVisible(false)});
        });
      }
    });
  }
}


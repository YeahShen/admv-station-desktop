import Router from '@koa/router';
import multer from '@koa/multer';

const router = new Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/recevie/video-info', upload.single('file'), async (ctx) => {
  if (!getRuntimeConfig('appRunSettings.enableSendVideoInfoApi')) {
    ctx.body = `'amy station' send video api is diaable'`;
    return;
  }

  const { category, title, fh, publishData, publisher, artist, type } = ctx.request.body as any;

  const file = ctx.file;

  const vInfo = {
    category,
    title,
    fh,
    publishData,
    publisher,
    posterData: file,
    artist,
    type,
  };

  // commonDialogPool.getByName('film/create-video-dialog').forEach((dia) => {
  //   dia.browserWindowEntity.webContents.send(SEND_EVENT.VIDEO_INFO, vInfo)

  //   if (dia.browserWindowEntity.isMinimized()) {
  //     dia.browserWindowEntity.restore() // 从最小化恢复
  //   }

  //   dia.browserWindowEntity.setAlwaysOnTop(true)

  //   dia.browserWindowEntity.show() // 如果被隐藏则显示出来
  //   dia.browserWindowEntity.focus() // 拉到前台并获得键盘焦点
  //   dia.browserWindowEntity.setAlwaysOnTop(false)
  // })

  ctx.body = 'success';
});

export { router };

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

const bvid = 'BV1UE41147KC';
const endpoint = `https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`;
const destination = path.join(__dirname, '../source/mosh-sql-video-index.json');

https.get(endpoint, {headers: {'User-Agent': 'Mozilla/5.0'}}, (response) => {
  let body = '';
  response.setEncoding('utf8');
  response.on('data', (chunk) => { body += chunk; });
  response.on('end', () => {
    const payload = JSON.parse(body);
    if (payload.code !== 0 || payload.data?.pages?.length !== 155) {
      throw new Error(`unexpected video index: ${payload.code}, ${payload.data?.pages?.length} parts`);
    }
    let topic = 0;
    const pages = payload.data.pages.map((page) => {
      if (page.part.includes('【') && /章】/.test(page.part)) topic++;
      return {
        page: page.page,
        topic,
        title: page.part,
        durationSeconds: page.duration,
        cid: page.cid,
        url: `https://www.bilibili.com/video/${bvid}/?p=${page.page}`,
        contentStatus: '未逐集核对',
      };
    });
    if (topic !== 15) throw new Error(`unexpected topic count: ${topic}`);
    fs.writeFileSync(destination, JSON.stringify({bvid, source: endpoint, pages}, null, 2) + '\n');
    console.log(`Saved ${pages.length} video parts across ${topic} topics`);
  });
}).on('error', (error) => { throw error; });

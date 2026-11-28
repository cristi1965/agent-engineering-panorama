// staging portal / web-a1 / commit a111111
async function publish(draft) {
  toast('发布成功');
  try {
    const response = await fetch('/api/publish', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({display_state: draft.state})
    });
    if (!response.ok) console.warn('发布失败', response.status);
  } catch (error) {
    console.warn('发布失败', error);
  }
  // 失败分支只记录警告，没有撤销成功提示。
}

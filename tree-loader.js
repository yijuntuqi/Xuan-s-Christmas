const TREE_PATH = /^\/t\/([a-f0-9]{32})\/?$/;

function validateManifest(data, treeId) {
  if (!data || typeof data.config !== "object" || !Array.isArray(data.photos)) {
    throw new Error("圣诞树数据格式不完整");
  }
  const { config } = data;
  for (const field of ["pageTitle", "brand", "recipient", "letterTitle", "tagline", "introEyebrow", "dedicationFoot"]) {
    if (typeof config[field] !== "string" || !config[field].trim()) {
      throw new Error(`圣诞树配置缺少 ${field}`);
    }
  }
  if (!Number.isInteger(config.year)) throw new Error("圣诞树配置 year 无效");
  if (!Array.isArray(config.letterMessage) || !config.letterMessage.length ||
      config.letterMessage.some((line) => typeof line !== "string" || !line.trim())) {
    throw new Error("圣诞树配置 letterMessage 无效");
  }
  if (!Array.isArray(config.wishes) || !config.wishes.length || config.wishes.some((wish) =>
    !wish || typeof wish.zh !== "string" || !wish.zh.trim() || typeof wish.en !== "string" || !wish.en.trim()
  )) {
    throw new Error("圣诞树配置 wishes 无效");
  }
  const prefix = `/trees/${treeId}/`;
  for (const photo of data.photos) {
    if (!photo || typeof photo.name !== "string" ||
        typeof photo.url !== "string" || !photo.url.startsWith(prefix) ||
        typeof photo.fullUrl !== "string" || !photo.fullUrl.startsWith(prefix)) {
      throw new Error("照片数据无效或指向其他圣诞树");
    }
  }
  return { id: treeId, config, photos: data.photos };
}

export async function loadCurrentTree() {
  const match = window.location.pathname.match(TREE_PATH);
  if (!match) throw new Error("这不是有效的圣诞树专属链接");
  const id = match[1];
  let response;
  try {
    response = await fetch(`/trees/${id}/manifest.json`);
  } catch (error) {
    throw new Error(`圣诞树数据加载失败：${error.message}`);
  }
  if (!response.ok) throw new Error(`圣诞树数据加载失败：HTTP ${response.status}`);
  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error(`圣诞树数据解析失败：${error.message}`);
  }
  return validateManifest(data, id);
}

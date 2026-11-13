// 仅供开发流程演示；不属于通过价格、图片及授权审核的正式目录。
const groups = [
  ['rice', [['egg-fried-rice', '蛋炒饭'], ['kung-pao-chicken-rice', '宫保鸡丁盖饭'], ['japanese-chicken-curry-rice', '日式咖喱鸡肉饭']]],
  ['noodles', [['lanzhou-beef-noodles', '兰州牛肉面'], ['wuhan-hot-dry-noodles', '武汉热干面'], ['spaghetti-bolognese', '番茄肉酱意大利面']]],
  ['rice-noodles', [['yunnan-crossing-bridge-noodles', '云南过桥米线'], ['stir-fried-beef-ho-fun', '干炒牛河'], ['liuzhou-luosifen', '柳州螺蛳粉']]],
  ['drinks', [['unsweetened-soy-milk', '无糖豆浆'], ['jasmine-milk-tea', '茉莉鲜奶茶'], ['americano', '美式咖啡']]],
];
const demoDishes = [];
groups.forEach(([series, dishes]) => dishes.forEach(([id, name]) => {
  demoDishes.push({ id, name, series, category: series, enabled: true, demo: true,
    description: '候选菜品，仅供开发流程演示。', priceMin: null, priceMax: null, image: '' });
}));
module.exports = { demoDishes };

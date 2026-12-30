// 게임에서 일어난 일을 알리는 통로. 플레이어와 적은 소리나 이펙트를 직접 몰라도 된다.
const Events = {
  handlers: [],
  on(handler) { this.handlers.push(handler); },
  emit(name, data) { this.handlers.forEach(h => h(name, data)); }
};

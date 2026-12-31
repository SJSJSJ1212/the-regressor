// 비밀 코드: 설정의 코드창에 입력하면 숨은 캐릭터를 얻는다. 얻은 캐릭터는 저장소에 남는다.
// 코드 글자는 소스에 적지 않고 해시만 둔다. 눈으로 훑어서는 알 수 없게 하는 정도이고, 보안 장치는 아니다
const SecretCodes = {
  key: 'unlocked-characters',
  codes: { '922f633542095a7a': 'chaerin' }, // 해시 → 캐릭터 id
  unlocked: new Set(),

  // 띄어쓰기와 대소문자, 유니코드 표기 차이는 무시하고 64비트 해시(FNV-1a 두 가지 씨앗)를 만든다
  hash(text) {
    const s = String(text).normalize('NFC').toLowerCase().replace(/\s+/g, '');
    let a = 0x811c9dc5, b = 0x01000193 ^ 0x9e3779b9;
    for (let i = 0; i < s.length; i++) {
      a = Math.imul(a ^ s.charCodeAt(i), 0x01000193) >>> 0;
      b = Math.imul(b ^ s.charCodeAt(i), 0x85ebca6b) >>> 0;
    }
    return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
  },
  load(storage) {
    try { JSON.parse(storage?.getItem(this.key) ?? '[]').forEach(id => this.unlocked.add(id)); } catch { /* 저장이 깨졌으면 처음부터 */ }
  },
  has(id) { return this.unlocked.has(id); },
  // 코드를 넣어 본다. 맞으면 { id, fresh }(fresh: 처음 얻었는지), 틀리면 null
  enter(text, storage) {
    const id = this.codes[this.hash(text)];
    if (!id) return null;
    const fresh = !this.unlocked.has(id);
    this.unlocked.add(id);
    try { storage?.setItem(this.key, JSON.stringify([...this.unlocked])); } catch { /* 이번 실행 동안만 */ }
    return { id, fresh };
  },
  // 고를 수 있는 캐릭터: 숨은 캐릭터는 얻은 뒤에만
  visible() { return Characters.list().filter(c => !c.secret || this.has(c.id)); }
};

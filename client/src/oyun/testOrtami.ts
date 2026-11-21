// Otomatik test (Playwright/CDP, headless tarayıcı) ortamında müzik/ses çalınmaz: test oturumları kullanıcının bilgisayarında sessizce çalışsın.
// Normal tarayıcıda (kullanıcı) hiçbir şey değişmez. Elle kapatmak için adrese ?sessiz eklenebilir.
export function testOrtami(): boolean {
  try {
    return navigator.webdriver === true || /HeadlessChrome|HeadlessEdg/i.test(navigator.userAgent) || new URLSearchParams(location.search).has('sessiz');
  } catch { return false; }
}

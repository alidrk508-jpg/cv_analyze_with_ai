const fs = require('node:fs');
const base64 = 'JVBERi0xLjUKJeLjz9MKMSAwIG9iago8PC9UeXBlIC9DYXRhbG9nIC9QYWdlcyAyIDAgUiAvT3V0bGluZXMgMyAwIFI+PgplbmRvYmoKMiAwIG9iago8PC9UeXBlIC9QYWdlcyAvQ291bnQgMSAvS2lkcyBbNCAwIFJdPj4KZW5kb2JqCjQgMCBvYmoKPDwvVHlwZSAvUGFnZSAvUGFyZW50IDIgMCBSIC9NZWRpYUJveCBbMCAwIDU5MiA4NDJdIC9Db250ZW50cyA1IDAgUiAvUmVzb3VyY2VzIDw8L0ZvbnQgPDwvRjEgNiAwIFI+Pj4+Pj4KZW5kb2JqCjUgMCBvYmoKPDwvTGVuZ3RoIDQ0Pj4Kc3RyZWFtCkJUCjcwIDcwIFRkCihIZWxsbyBXb3JsZCkgVGoKRVQKZW5kc3RyZWFtCmVuZG9iago2IDAgb2JqCjw8L1R5cGUgL0ZvbnQgL1N1YnR5cGUgL1R5cGUxIC9CYXNlRm9udCAvSGVsdmV0aWNhPj4KZW5kb2JqCnhyZWYKMCA3CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDExMCAwMDAwMCBuIAowMDAwMDAwMDc5IDAwMDAwIG4gCjAwMDAwMDAxNTAgMDAwMDAgbiAKMDAwMDAwMDIxNSAwMDAwMCBuIAowMDAwMDAwMzM0IDAwMDAwIG4gCjAwMDAwMDA0NDkgMDAwMDAgbiAKMDAwMDAwMDUyOCAwMDAwMCBuIAp0cmFpbGVyCjw8L1NpemUgNyAvUm9vdCAxIDAgUiAvSW5mbyA4IDAgUiA+PgpzdGFydHhyZWYKNTc4CiUlRU9G';
fs.writeFileSync('tmp-test.pdf', Buffer.from(base64, 'base64'));
const form = new FormData();
form.append('cv', fs.createReadStream('tmp-test.pdf'), { filename: 'test.pdf', contentType: 'application/pdf' });
fetch('http://127.0.0.1:3001/analyze', { method: 'POST', body: form })
  .then(async (res) => {
    console.log('STATUS', res.status);
    console.log(await res.text());
  })
  .catch((err) => console.error('ERR', err));

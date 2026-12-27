import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFeed,cleanText} from './feeds.js';
const now=Date.parse('2026-12-27T12:00:00Z');
const source={id:'tc-saas',name:'Test',topic:'SaaS'};
test('RSS accepts recent articles and normalizes links',()=>{
 const xml='<rss><channel><item><title>New SaaS release</title><link>https://example.com/story?utm_source=rss</link><pubDate>Sun, 27 Dec 2026 10:00:00 GMT</pubDate><description>&lt;p&gt;A product update&lt;/p&gt;</description></item></channel></rss>';
 const a=parseFeed(xml,source,now);assert.equal(a.length,1);assert.equal(a[0].url,'https://example.com/story');assert.equal(a[0].summary,'A product update');
});
test('old and undated articles are excluded',()=>{
 const xml='<rss><channel><item><title>Old</title><link>https://example.com/old</link><pubDate>Fri, 25 Dec 2026 10:00:00 GMT</pubDate></item><item><title>No date</title><link>https://example.com/none</link></item></channel></rss>';
 assert.equal(parseFeed(xml,source,now).length,0);
});
test('Atom alternate links are supported',()=>{
 const xml='<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Software launch</title><link rel="alternate" href="https://example.com/atom"/><published>2026-12-27T11:00:00Z</published><summary>New release</summary></entry></feed>';
 assert.equal(parseFeed(xml,source,now)[0].url,'https://example.com/atom');
});
test('broad feed filters unrelated stories',()=>{
 const xml='<rss><channel><item><title>New camera</title><link>https://example.com/camera</link><pubDate>Sun, 27 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>';
 assert.equal(parseFeed(xml,{...source,id:'verge'},now).length,0);
});


test('strict publication window rejects future and updated-only entries',()=>{
 const xml='<feed><entry><title>Future</title><link href="https://example.com/future"/><published>2026-12-27T12:01:00Z</published></entry><entry><title>Updated only</title><link href="https://example.com/updated"/><updated>2026-12-27T11:00:00Z</updated></entry></feed>';
 assert.equal(parseFeed(xml,source,now).length,0);
});
test('invalid feeds report errors instead of a successful empty collection',()=>{
 assert.throws(()=>parseFeed('<rss><channel></rss>',source,now),/Invalid XML/);
 assert.throws(()=>parseFeed('<html><body>Unavailable</body></html>',source,now),/Unrecognized/);
});
test('HTML entities are decoded and markup is removed',()=>{
 assert.equal(cleanText('A &#8217; &amp; &lt;tag&gt;'),"A ’ & &lt;tag&gt;");
});

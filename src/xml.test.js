import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parse, serialize, XNode } from './xml.js';

describe('Parse', () => {
  it('simple element', () => {
    const doc = parse('<root/>');
    assert.equal(doc.children[0].name, 'root');
  });
  it('nested elements', () => {
    const doc = parse('<a><b><c/></b></a>');
    assert.equal(doc.children[0].children[0].name, 'b');
    assert.equal(doc.children[0].children[0].children[0].name, 'c');
  });
  it('text content', () => {
    const doc = parse('<p>Hello World</p>');
    assert.equal(doc.children[0].textContent, 'Hello World');
  });
  it('attributes', () => {
    const doc = parse('<div id="main" class="container"></div>');
    assert.equal(doc.children[0].getAttribute('id'), 'main');
    assert.equal(doc.children[0].getAttribute('class'), 'container');
  });
  it('self-closing', () => {
    const doc = parse('<br/><hr/>');
    assert.equal(doc.children.length, 2);
  });
  it('mixed content', () => {
    const doc = parse('<p>Hello <b>World</b></p>');
    assert.equal(doc.children[0].textContent, 'Hello World');
  });
  it('entities', () => {
    const doc = parse('<p>&lt;script&gt;</p>');
    assert.equal(doc.children[0].textContent, '<script>');
  });
  it('comments skipped', () => {
    const doc = parse('<!-- comment --><root/>');
    assert.equal(doc.children[0].name, 'root');
  });
  it('PI skipped', () => {
    const doc = parse('<?xml version="1.0"?><root/>');
    assert.equal(doc.children[0].name, 'root');
  });
});

describe('Query', () => {
  it('getElementsByTagName', () => {
    const doc = parse('<root><a/><b/><a/></root>');
    assert.equal(doc.getElementsByTagName('a').length, 2);
  });
  it('querySelector by tag', () => {
    const doc = parse('<root><a id="first"/><a id="second"/></root>');
    assert.equal(doc.querySelector('a').getAttribute('id'), 'first');
  });
  it('querySelector by id', () => {
    const doc = parse('<root><a id="x"/><b id="y"/></root>');
    assert.equal(doc.querySelector('#y').name, 'b');
  });
  it('querySelector by class', () => {
    const doc = parse('<root><a class="foo"/><b class="bar"/></root>');
    assert.equal(doc.querySelector('.bar').name, 'b');
  });
  it('querySelectorAll', () => {
    const doc = parse('<root><p class="x"/><p class="y"/><p class="x"/></root>');
    assert.equal(doc.querySelectorAll('.x').length, 2);
  });
  it('no match returns null', () => {
    const doc = parse('<root/>');
    assert.equal(doc.querySelector('nope'), null);
  });
});

describe('Serialize', () => {
  it('self-closing', () => { assert.equal(serialize(parse('<br/>')), '<br/>'); });
  it('with children', () => { assert.equal(serialize(parse('<a><b/></a>')), '<a><b/></a>'); });
  it('text', () => { assert.equal(serialize(parse('<p>hi</p>')), '<p>hi</p>'); });
  it('attributes', () => { 
    const s = serialize(parse('<div id="x"/>'));
    assert.ok(s.includes('id="x"'));
  });
  it('roundtrip', () => {
    const xml = '<root><child attr="val">text</child></root>';
    assert.equal(serialize(parse(xml)), xml);
  });
  it('entities roundtrip', () => {
    const doc = parse('<p>&lt;b&gt;</p>');
    assert.equal(serialize(doc), '<p>&lt;b&gt;</p>');
  });
});

// xml.js — Simple XML parser

export class XNode {
  constructor(type, name = '', attrs = {}, children = [], text = '') {
    this.type = type; // 'element', 'text', 'comment', 'document'
    this.name = name;
    this.attributes = attrs;
    this.children = children;
    this.text = text;
  }

  get textContent() {
    if (this.type === 'text') return this.text;
    return this.children.map(c => c.textContent).join('');
  }

  getAttribute(name) { return this.attributes[name]; }
  setAttribute(name, value) { this.attributes[name] = value; }

  getElementsByTagName(tag) {
    const results = [];
    const walk = (node) => {
      if (node.type === 'element' && node.name === tag) results.push(node);
      for (const child of node.children) walk(child);
    };
    walk(this);
    return results;
  }

  querySelector(selector) {
    const results = this.querySelectorAll(selector);
    return results[0] || null;
  }

  querySelectorAll(selector) {
    const results = [];
    const walk = (node) => {
      if (node.type !== 'element') return;
      if (matchSelector(node, selector)) results.push(node);
      for (const child of node.children) walk(child);
    };
    for (const child of this.children) walk(child);
    return results;
  }
}

function matchSelector(node, selector) {
  if (selector.startsWith('.')) return node.attributes.class?.split(' ').includes(selector.slice(1));
  if (selector.startsWith('#')) return node.attributes.id === selector.slice(1);
  if (selector.includes('[')) {
    const [tag, attrPart] = selector.split('[');
    const attr = attrPart.replace(']', '').split('=');
    return (!tag || node.name === tag) && node.attributes[attr[0]] === (attr[1]?.replace(/['"]/g, '') ?? undefined);
  }
  return node.name === selector;
}

// ===== Parser =====
export function parse(xml) {
  const doc = new XNode('document');
  let pos = 0;

  function skipWS() { while (pos < xml.length && ' \t\n\r'.includes(xml[pos])) pos++; }

  function parseNodes(parent) {
    while (pos < xml.length) {
      skipWS();
      if (pos >= xml.length) break;

      if (xml[pos] === '<') {
        if (xml.slice(pos, pos + 4) === '<!--') {
          pos += 4;
          const end = xml.indexOf('-->', pos);
          pos = end + 3;
          continue;
        }
        if (xml[pos + 1] === '/') break; // closing tag
        if (xml.slice(pos, pos + 2) === '<?') {
          pos = xml.indexOf('?>', pos) + 2;
          continue;
        }
        parent.children.push(parseElement());
      } else {
        // Text node
        let text = '';
        while (pos < xml.length && xml[pos] !== '<') text += xml[pos++];
        if (text) parent.children.push(new XNode('text', '', {}, [], decodeEntities(text.replace(/\s+/g, ' '))));
      }
    }
  }

  function parseElement() {
    pos++; // skip <
    let name = '';
    while (pos < xml.length && !'> /\t\n\r'.includes(xml[pos])) name += xml[pos++];
    
    const attrs = parseAttributes();
    skipWS();
    
    if (xml[pos] === '/' && xml[pos + 1] === '>') {
      pos += 2; // self-closing
      return new XNode('element', name, attrs);
    }
    
    pos++; // skip >
    const element = new XNode('element', name, attrs);
    parseNodes(element);
    
    // Skip closing tag
    if (pos < xml.length && xml.slice(pos, pos + 2) === '</') {
      pos = xml.indexOf('>', pos) + 1;
    }
    
    return element;
  }

  function parseAttributes() {
    const attrs = {};
    while (pos < xml.length) {
      skipWS();
      if (xml[pos] === '>' || xml[pos] === '/') break;
      let name = '';
      while (pos < xml.length && !'=>/\t\n\r '.includes(xml[pos])) name += xml[pos++];
      if (!name) break;
      skipWS();
      if (xml[pos] === '=') {
        pos++; skipWS();
        const quote = xml[pos]; pos++;
        let value = '';
        while (pos < xml.length && xml[pos] !== quote) value += xml[pos++];
        pos++; // skip closing quote
        attrs[name] = decodeEntities(value);
      } else {
        attrs[name] = '';
      }
    }
    return attrs;
  }

  parseNodes(doc);
  return doc;
}

function decodeEntities(str) {
  return str.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
}

function encodeEntities(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ===== Serialize =====
export function serialize(node) {
  if (node.type === 'text') return encodeEntities(node.text);
  if (node.type === 'document') return node.children.map(serialize).join('');
  
  let attrs = Object.entries(node.attributes).map(([k, v]) => ` ${k}="${encodeEntities(v)}"`).join('');
  if (node.children.length === 0) return `<${node.name}${attrs}/>`;
  return `<${node.name}${attrs}>${node.children.map(serialize).join('')}</${node.name}>`;
}

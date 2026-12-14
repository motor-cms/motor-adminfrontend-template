// Bullet typed as text: "• Punkt" from notes, chats or plain web text.
const TEXT_BULLET = /^[\s ]*[•·▪◦‣●○■□–]\s*/

const LINE_BLOCKS = new Set(['p', 'div'])

function tagOf(node: Node): string {
  return node.nodeType === 1 ? (node as Element).tagName.toLowerCase() : ''
}

function hasText(node: Node): boolean {
  return /[^\s ]/.test(node.textContent ?? '')
}

/** "• a<br>• b" in one block: one paragraph per line (copies, the block stays untouched). */
function splitAtLineBreaks(block: Element): Element[] {
  const doc = block.ownerDocument
  const lines: Element[] = [doc.createElement('p')]
  for (const child of Array.from(block.childNodes)) {
    if (tagOf(child) === 'br') lines.push(doc.createElement('p'))
    else lines[lines.length - 1]!.appendChild(child.cloneNode(true))
  }
  return lines.filter(hasText)
}

function stripTextBullet(line: Element) {
  const walker = line.ownerDocument.createTreeWalker(line, 4 /* NodeFilter.SHOW_TEXT */)
  while (walker.nextNode()) {
    if (!hasText(walker.currentNode)) continue
    walker.currentNode.textContent = (walker.currentNode.textContent ?? '').replace(TEXT_BULLET, '')
    return
  }
}

function previousElement(node: Element): Element | null {
  let previous = node.previousSibling
  while (previous && previous.nodeType === 3 && !hasText(previous)) previous = previous.previousSibling
  return previous?.nodeType === 1 ? previous as Element : null
}

/**
 * Lines starting with a typed bullet become list items; a run of them joins a
 * bullet list right before it. Pasted as is, a "• Punkt" line stayed a
 * paragraph with a literal bullet next to real list items (EN-2491).
 * Blocks where only some lines start with a bullet stay untouched.
 */
export function convertTextBullets(html: string): string {
  if (!/[•·▪◦‣●○■□–]/.test(html)) return html
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const blocks = Array.from(doc.body.querySelectorAll('p, div'))
    .filter(block => !block.closest('li, td, th') && !Array.from(block.children).some(child => LINE_BLOCKS.has(tagOf(child))))
  for (const block of blocks) {
    const lines = splitAtLineBreaks(block)
    if (!lines.length || !lines.every(line => TEXT_BULLET.test(line.textContent ?? ''))) continue
    const previous = previousElement(block)
    const list = previous && tagOf(previous) === 'ul' ? previous : doc.createElement('ul')
    for (const line of lines) {
      stripTextBullet(line)
      const item = doc.createElement('li')
      item.appendChild(line)
      list.appendChild(item)
    }
    if (list === previous) block.remove()
    else block.replaceWith(list)
  }
  return doc.body.innerHTML
}

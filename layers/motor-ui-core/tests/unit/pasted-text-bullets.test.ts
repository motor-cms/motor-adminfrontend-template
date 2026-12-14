// @vitest-environment happy-dom
// EN-2491: Eingefügte Zeilen mit getipptem „•“ blieben Absätze mit Punkt-Zeichen neben echten Listenpunkten.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { convertTextBullets } from '../../app/utils/pasted-text-bullets'

describe('convertTextBullets', () => {
  it('hängt Zeilen mit „•“ als Listenpunkte an die Liste davor', () => {
    expect(convertTextBullets('<ul><li>Das ist test 1</li><li>Das ist test 2</li></ul><p>• Das ist test 3</p>'))
      .toBe('<ul><li>Das ist test 1</li><li>Das ist test 2</li><li><p>Das ist test 3</p></li></ul>')
  })

  it('teilt „•“-Zeilen mit Zeilenumbruch in einzelne Punkte, Formatierung bleibt', () => {
    expect(convertTextBullets('<div>• Eins<br>• <b>Zwei</b></div><p>Kein Punkt</p>'))
      .toBe('<ul><li><p>Eins</p></li><li><p><b>Zwei</b></p></li></ul><p>Kein Punkt</p>')
  })

  it('lässt Absätze, in denen nur manche Zeilen einen Punkt haben, und Text ohne Punkte unverändert', () => {
    expect(convertTextBullets('<p>Einleitung<br>• Punkt</p>')).toBe('<p>Einleitung<br>• Punkt</p>')
    expect(convertTextBullets('<p>Normaler Text</p>')).toBe('<p>Normaler Text</p>')
  })
})

describe('FormInputsRichTextEditor', () => {
  const src = readFileSync(resolve(__dirname, '../../app/components/form/inputs/RichTextEditor.vue'), 'utf8')

  it('wandelt getippte Punkte beim Einfügen um', () => {
    expect(src).toContain('transformPastedHTML: convertTextBullets')
  })

  it('zeigt Listen ohne Tailwind Typography', () => {
    expect(src).toMatch(/:deep\(\.tiptap ul\) \{\s*list-style: disc;/)
    expect(src).toMatch(/:deep\(\.tiptap ol\) \{\s*list-style: decimal;/)
  })
})

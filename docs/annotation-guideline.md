# Annotation guideline

The gold reference represents what was spoken, not what the learner intended to say.

| Event                         | Representation               | Example                     |
| ----------------------------- | ---------------------------- | --------------------------- |
| Filler                        | Write the audible filler     | `um`, `uh`, `er`, `hmm`     |
| Repetition                    | Repeat every completed token | `I I think`                 |
| False start                   | Keep both parts              | `I went—actually, I stayed` |
| Partial word                  | Add a trailing hyphen        | `environ-`                  |
| Unintelligible speech         | Use a fixed marker           | `[inaudible]`               |
| Vietnamese expression         | Preserve Vietnamese spelling | `giữ nguyên tiếng Việt`     |
| Identifiable mispronunciation | Write the identifiable word  | `comfortable`               |
| Ambiguous word                | Do not guess                 | `[inaudible]`               |

Two annotators should transcribe every frozen evaluation sample independently. A senior annotator adjudicates disagreements. Keep raw annotations and the adjudicated reference so annotation uncertainty remains auditable.

Punctuation may represent obvious boundaries, but punctuation differences are removed by the standard word metric. Do not remove pauses from authoritative audio, and do not use a model-generated transcript as the initial annotation.

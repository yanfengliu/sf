// Works the survey of the cliffs out away from the page (survey.js).
import { buffers, survey } from './survey.js';
self.onmessage = ({ data }) => survey(data).then(o => self.postMessage({ o }, buffers(o)), e => self.postMessage({ bad: String(e?.stack ?? e) }));

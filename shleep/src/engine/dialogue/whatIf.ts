import type { Story } from 'inkjs';
import type { Scalar } from '../types';

/**
 * Lets a story go on as if something had happened: as long as held() names a VAR, it keeps that value, whatever the script assigns to it.
 * The function that comes back writes the held values into the story.
 */
export function holdVars(story: Story, held: () => Record<string, Scalar> | null): () => void {
  const vars = story.variablesState;
  const set = vars.SetGlobal.bind(vars);
  let own = false;
  const put = (name: string, value: Scalar) => {
    own = true;
    try {
      vars.$(name, value);
    } finally {
      own = false;
    }
  };
  vars.SetGlobal = (name, value) => {
    const h = held();
    if (!own && name && h && name in h) put(name, h[name]);
    else set(name, value);
    return undefined;
  };
  return () => {
    for (const [name, value] of Object.entries(held() ?? {})) if (vars.GlobalVariableExistsWithName(name)) put(name, value);
  };
}

import { describe, expect, it } from 'vitest';
import { canEditProjectStatus, isProjectStatusOption, PROJECT_STATUS_OPTIONS } from './projectStatus';

describe('projectStatus', () => {
  it('lista os quatro status que o site já usa', () => {
    expect([...PROJECT_STATUS_OPTIONS]).toEqual(['Active', 'Development', 'Research', 'On Hold']);
  });

  it('só aceita um dos status da lista, com a mesma grafia', () => {
    expect(isProjectStatusOption('Development')).toBe(true);
    expect(isProjectStatusOption('development')).toBe(false);
    expect(isProjectStatusOption('Completed')).toBe(false);
    expect(isProjectStatusOption(undefined)).toBe(false);
  });

  it('só líder ou admin edita', () => {
    expect(canEditProjectStatus(true, false)).toBe(true);
    expect(canEditProjectStatus(false, true)).toBe(true);
    expect(canEditProjectStatus(false, false)).toBe(false);
  });
});

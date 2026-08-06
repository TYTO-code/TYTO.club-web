import { useState } from 'react';
import { Wand2, Download } from 'lucide-react';
import { ToolPanel, CopyButton, labelClass, buttonPrimaryClass, buttonGhostClass } from './DevToolsUI';
import {
  FAKE_DATA_FIELDS,
  generateFakeDataset,
  fakeDatasetToCsv,
  type FakeDataFieldId,
  type FakeDataRecord,
} from '../../utils/devtools/fakeData';
import { downloadFile } from '../../utils/devtools/browser';

const QUANTITY_OPTIONS = [1, 5, 10, 25, 50, 100];
const DEFAULT_FIELDS: FakeDataFieldId[] = ['firstName', 'lastName', 'email', 'phone'];

export default function FakeDataGeneratorTool() {
  const [selectedFields, setSelectedFields] = useState<FakeDataFieldId[]>(DEFAULT_FIELDS);
  const [quantity, setQuantity] = useState(10);
  const [dataset, setDataset] = useState<FakeDataRecord[]>(() => generateFakeDataset(10, DEFAULT_FIELDS));

  const toggleField = (id: FakeDataFieldId) => {
    setSelectedFields((current) =>
      current.includes(id) ? current.filter((field) => field !== id) : [...current, id]
    );
  };

  const handleGenerate = () => {
    if (selectedFields.length === 0) return;
    setDataset(generateFakeDataset(quantity, selectedFields));
  };

  const activeFields = FAKE_DATA_FIELDS.filter((field) => selectedFields.includes(field.id));
  const jsonOutput = JSON.stringify(dataset, null, 2);
  const csvOutput = fakeDatasetToCsv(dataset, selectedFields);

  return (
    <ToolPanel icon={Wand2} title="Fake Data Generator" description="Gere registros fictícios para popular testes e mocks.">
      <div className="space-y-5">
        <div className="space-y-2">
          <label className={labelClass}>Campos</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {FAKE_DATA_FIELDS.map((field) => (
              <label
                key={field.id}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer select-none transition-colors ${
                  selectedFields.includes(field.id)
                    ? 'border-violet-500/40 bg-violet-500/10 text-violet-200'
                    : 'border-white/10 bg-black/20 text-slate-400 hover:border-white/20'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedFields.includes(field.id)}
                  onChange={() => toggleField(field.id)}
                  className="h-3.5 w-3.5 rounded border-white/20 bg-black/40 accent-violet-500"
                />
                {field.label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-2">
            <label className={labelClass}>Quantidade de registros</label>
            <div className="flex gap-1.5 flex-wrap">
              {QUANTITY_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setQuantity(option)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold transition-all border ${
                    quantity === option
                      ? 'bg-violet-500/20 text-violet-300 border-violet-500/40'
                      : 'bg-white/5 text-slate-400 border-white/10 hover:border-white/20'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={selectedFields.length === 0}
            className={`${buttonPrimaryClass} ml-auto`}
          >
            <Wand2 className="h-3.5 w-3.5" /> Gerar dados
          </button>
        </div>

        {selectedFields.length === 0 ? (
          <p className="text-xs text-slate-500 italic">Selecione ao menos um campo para gerar os dados.</p>
        ) : (
          <>
            <div className="overflow-auto max-h-96 rounded-lg border border-white/10">
              <table className="w-full text-xs">
                <thead className="bg-black/40 sticky top-0">
                  <tr>
                    {activeFields.map((field) => (
                      <th key={field.id} className="text-left font-bold uppercase tracking-wider text-slate-400 px-3 py-2 whitespace-nowrap">
                        {field.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dataset.map((record, index) => (
                    <tr key={index} className="border-t border-white/5 hover:bg-white/[0.03]">
                      {activeFields.map((field) => (
                        <td key={field.id} className="px-3 py-2 font-mono text-slate-200 whitespace-nowrap">
                          {record[field.id]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-2">
              <CopyButton getText={() => jsonOutput} label="Copiar JSON" />
              <CopyButton getText={() => csvOutput} label="Copiar CSV" />
              <button
                type="button"
                onClick={() => downloadFile('fake-data.json', jsonOutput, 'application/json')}
                className={buttonGhostClass}
              >
                <Download className="h-3.5 w-3.5" /> Baixar JSON
              </button>
              <button
                type="button"
                onClick={() => downloadFile('fake-data.csv', csvOutput, 'text/csv')}
                className={buttonGhostClass}
              >
                <Download className="h-3.5 w-3.5" /> Baixar CSV
              </button>
            </div>
          </>
        )}
      </div>
    </ToolPanel>
  );
}

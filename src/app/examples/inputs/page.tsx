'use client';

import { useState } from 'react';
import FormRow from '@/components/ui/form-row';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Radio, RadioGroup } from '@/components/ui/radio';
import { Button } from '@/components/ui/button';

export default function InputsExamplePage() {
  const [color, setColor] = useState('red');
  const [agree, setAgree] = useState(false);
  const [size, setSize] = useState('m');

  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">入力コンポーネント例</h1>

      <form className="space-y-4 max-w-xl" onSubmit={(e)=>e.preventDefault()}>
        <FormRow id="color" label="好きな色">
          <Select id="color" value={color} onChange={(e) => setColor(e.target.value)}>
            <option value="red">赤</option>
            <option value="green">緑</option>
            <option value="blue">青</option>
          </Select>
        </FormRow>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Checkbox id="agree" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <Label htmlFor="agree">利用規約に同意します</Label>
          </div>
        </div>

        <FormRow id="size" label="サイズ">
          <RadioGroup className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2">
              <Radio name="size" value="s" checked={size==='s'} onChange={() => setSize('s')} />
              <span>S</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <Radio name="size" value="m" checked={size==='m'} onChange={() => setSize('m')} />
              <span>M</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <Radio name="size" value="l" checked={size==='l'} onChange={() => setSize('l')} />
              <span>L</span>
            </label>
          </RadioGroup>
        </FormRow>

        <Button type="submit">送信</Button>
      </form>
    </section>
  );
}

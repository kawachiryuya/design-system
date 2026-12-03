import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { Checkbox, CheckboxGroup } from './Checkbox';
import { Caption } from '@sb-blocks/Caption';

/**
 * Checkbox stories — VR 集約モデル (§5-3)
 *
 * 3 節構成: Playground / Overview / EdgeCases。
 * box 状態 (unchecked/checked/indeterminate) × interaction + error + 付帯要素を Overview に集約。
 * CheckboxGroup (fieldset/legend + error 伝播) は props 単体で作れない複数インスタンス構造なので EdgeCases。
 * 会員登録フォーム等の動的 validation usage は guideline の「使用例」へ移設。
 * size / variant prop は無し (20×20 md 1 サイズ統一)。
 */
const meta: Meta<typeof Checkbox> = {
  title: 'Composites/Checkbox',
  component: Checkbox,
  argTypes: {
    checked: { control: 'boolean' },
    indeterminate: { control: 'boolean' },
    disabled: { control: 'boolean' },
    error: { control: 'boolean' },
    required: { control: 'boolean' },
    label: { control: 'text' },
    description: { control: 'text' },
    errorMessage: { control: 'text' },
  },
  args: {
    label: '利用規約に同意する',
  },
};

export default meta;
type Story = StoryObj<typeof Checkbox>;

// ── 1. Playground (視覚回帰対象外) ──────────────────────────────

export const Playground: Story = {
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: {
      description: {
        story: 'Controls から checked / indeterminate / disabled / error / required を切替。click でトグルすることを play test で保証。',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole('checkbox');
    await expect(checkbox).not.toBeChecked();
    await userEvent.click(checkbox);
    await expect(checkbox).toBeChecked();
    await userEvent.click(checkbox);
    await expect(checkbox).not.toBeChecked();
  },
};

// ── 2. Overview (視覚回帰対象) ──────────────────────────────────
// box 状態 × interaction (focus-visible は pseudo 強制) / error / required / description。

export const Overview: Story = {
  parameters: {
    pseudo: {
      focusVisible: ['#cb-focus input'],
    },
    docs: {
      description: {
        story: '視覚回帰用の総覧。box 状態 (unchecked / checked / indeterminate / disabled) と focus-visible、error (赤枠 + errorMessage)、required (label 右に * / aria-label=必須)、description を集約。',
      },
    },
  },
  render: () => (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="type-caption text-onSurface-subtle">box 状態 × interaction</div>
        <div className="flex flex-col gap-3">
          <Caption text="Unchecked (default)"><Checkbox label="未選択" /></Caption>
          <Caption text="Checked"><Checkbox label="選択済み" defaultChecked /></Caption>
          <Caption text="Indeterminate (一部選択)"><Checkbox label="全て選択" indeterminate /></Caption>
          <Caption text="Disabled (off / on)">
            <div className="flex gap-6">
              <Checkbox label="無効 off" disabled />
              <Checkbox label="無効 on" defaultChecked disabled />
            </div>
          </Caption>
          <Caption text="Focus-visible (pseudo 強制)">
            <div id="cb-focus"><Checkbox label="Focus 中" /></div>
          </Caption>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="type-caption text-onSurface-subtle">error / 付帯要素</div>
        <div className="flex flex-col gap-3">
          <Caption text="Error (errorMessage 必須、aria-invalid 自動付与)">
            <Checkbox label="プライバシーポリシーに同意" error errorMessage="同意が必要です" />
          </Caption>
          <Caption text="Error + indeterminate (塗りも赤)">
            <Checkbox label="全て選択" indeterminate error errorMessage="1 つ以上選んでください" />
          </Caption>
          <Caption text="Required (label 右に * / aria-label=必須)">
            <Checkbox label="必須項目" required />
          </Caption>
          <Caption text="With description (補足説明)">
            <Checkbox label="マーケティングメールを受け取る" description="新機能・キャンペーン情報を月 1 回お知らせ" />
          </Caption>
        </div>
      </div>
    </div>
  ),
};

// ── 3. EdgeCases (視覚回帰対象) ─────────────────────────────────
// CheckboxGroup = fieldset/legend + helpText + error の Context 伝播。props 単体では作れない複数インスタンス構造。
// 外側の `<fieldset disabled>` で止めた Checkbox (部品の disabled prop は渡っていない) も、props では作れないのでここ。
// 比べる用に、disabled prop で止めた同じ形を並べる。2 つの描画後の値が同じであることを play で確かめる。

/** input・ラベルの描画後の値 (見た目に効くものだけ) */
const disabledLook = (input: HTMLInputElement) => {
  const label = input.ownerDocument.querySelector<HTMLLabelElement>(`label[for="${input.id}"]`);
  const s = getComputedStyle(input);
  const l = label ? getComputedStyle(label) : null;
  return {
    opacity: s.opacity,
    cursor: s.cursor,
    boxShadow: s.boxShadow,
    labelColor: l?.color,
    labelCursor: l?.cursor,
  };
};

export const EdgeCases: Story = {
  parameters: {
    docs: {
      description: {
        story: 'CheckboxGroup (fieldset/legend + helpText、error は Context で全子 Checkbox に伝播) — 複数インスタンス構造。`<fieldset disabled>` の中の Checkbox (部品の disabled は渡していない) が disabled prop で止めたものと同じ見た目 (薄さ・カーソル・影・ラベルの色) になることを play で保証。会員登録等の動的 validation usage は guideline 使用例へ移設。',
      },
    },
  },
  render: () => (
    <div className="flex flex-col gap-6">
      <Caption text="CheckboxGroup (複数選択 + 共通 helpText)">
        <CheckboxGroup legend="通知設定" helpText="複数選択できます">
          <Checkbox label="メール通知" description="重要なお知らせをメールで受け取る" defaultChecked />
          <Checkbox label="プッシュ通知" description="ブラウザの通知を受け取る" />
          <Checkbox label="SMS 通知" description="緊急時のみ SMS で通知" />
        </CheckboxGroup>
      </Caption>
      <Caption text="CheckboxGroup (error が Context で全子に伝播、赤枠 + errorMessage)">
        <CheckboxGroup legend="利用規約" required error errorMessage="続けるには同意が必要です">
          <Checkbox label="利用規約とプライバシーポリシーに同意する" />
        </CheckboxGroup>
      </Caption>
      <Caption text="fieldset disabled の中">
        <fieldset disabled data-testid="fs-disabled" className="border-0 p-0 m-0 flex gap-6">
          <Checkbox label="無効 off" />
          <Checkbox label="無効 on" defaultChecked />
        </fieldset>
      </Caption>
      <Caption text="disabled prop (比べる用)">
        <div data-testid="prop-disabled" className="flex gap-6">
          <Checkbox label="無効 off" disabled />
          <Checkbox label="無効 on" defaultChecked disabled />
        </div>
      </Caption>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inFieldset = within(canvas.getByTestId('fs-disabled')).getAllByRole('checkbox') as HTMLInputElement[];
    const byProp = within(canvas.getByTestId('prop-disabled')).getAllByRole('checkbox') as HTMLInputElement[];
    for (const [i, input] of inFieldset.entries()) {
      await expect(input).toBeDisabled();
      await expect(disabledLook(input)).toEqual(disabledLook(byProp[i]));
    }
  },
};

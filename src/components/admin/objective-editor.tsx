'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LearningObjective } from '@/types/learning';

type ObjectiveEditorProps = {
    lessonId: string;
    objectives: LearningObjective[];
    onAdd: (lessonId: string, title: string, description: string) => Promise<void>;
    onDelete: (lessonId: string, objectiveId: string) => Promise<void>;
};

export function ObjectiveEditor({ lessonId, objectives, onAdd, onDelete }: ObjectiveEditorProps) {
    const [newTitle, setNewTitle] = useState('');
    const [newDescription, setNewDescription] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    const handleAdd = async () => {
        if (!newTitle.trim()) return;
        setIsAdding(true);
        try {
            await onAdd(lessonId, newTitle, newDescription);
            setNewTitle('');
            setNewDescription('');
        } finally {
            setIsAdding(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('この目標を削除しますか？')) return;
        await onDelete(lessonId, id);
    };

    return (
        <div className="mt-4 space-y-3 border-t pt-3">
            <h5 className="text-sm font-semibold">学習目標 (チェックリスト)</h5>
            <ul className="space-y-2">
                {objectives.map((obj) => (
                    <li key={obj.id} className="flex items-start justify-between gap-2 rounded border bg-white p-2 text-sm">
                        <div className="space-y-1">
                            <div className="font-medium">{obj.title}</div>
                            {obj.description && (
                                <p className="text-xs text-foreground/60 whitespace-pre-wrap">{obj.description}</p>
                            )}
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 shrink-0 text-lg"
                            onClick={() => handleDelete(obj.id)}
                        >
                            ×
                        </Button>
                    </li>
                ))}
                {objectives.length === 0 && <li className="text-xs text-foreground/60">まだ目標が設定されていません。</li>}
            </ul>
            <div className="space-y-2 rounded border bg-gray-50/50 p-3">
                <Input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="新しい目標 (例: 買うべき靴がわかった)"
                    className="h-8 text-sm"
                />
                <Textarea
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="補足説明 (任意)"
                    className="text-sm min-h-[60px]"
                />
                <div className="flex justify-end">
                    <Button size="sm" onClick={handleAdd} disabled={isAdding || !newTitle.trim()}>
                        追加
                    </Button>
                </div>
            </div>
        </div>
    );
}

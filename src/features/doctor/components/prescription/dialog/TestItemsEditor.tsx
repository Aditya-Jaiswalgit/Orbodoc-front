import { Plus, TestTube, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { TestItem } from "@/features/doctor/types/prescription";
import { createTest } from "@/features/doctor/utils/prescriptionHelpers";

type TestItemsEditorProps = {
  items: TestItem[];
  onChange: React.Dispatch<
    React.SetStateAction<{
      tests: TestItem[];
    } & Record<string, any>>
  >;
  onUpdate: (id: string, key: keyof TestItem, value: string) => void;
};

export function TestItemsEditor({
  items,
  onChange,
  onUpdate,
}: TestItemsEditorProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-lg">
          <TestTube className="h-5 w-5" /> Recommended Tests
        </CardTitle>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onChange((prev) => ({ ...prev, tests: [...prev.tests, createTest()] }))}
        >
          <Plus className="mr-2 h-4 w-4" /> Add Test
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((test, index) => (
          <div key={test.id} className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Test {index + 1}</p>
              <Button
                variant="ghost"
                size="icon"
                disabled={items.length === 1}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    tests: prev.tests.filter((item) => item.id !== test.id),
                  }))
                }
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              <Input
                placeholder="Test name"
                value={test.test_name}
                onChange={(event) => onUpdate(test.id!, "test_name", event.target.value)}
              />
              <Input
                placeholder="Priority"
                value={test.priority}
                onChange={(event) => onUpdate(test.id!, "priority", event.target.value)}
              />
              <Input
                placeholder="Instructions"
                value={test.instructions}
                onChange={(event) => onUpdate(test.id!, "instructions", event.target.value)}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Play, Brain, Wrench, Flag } from "lucide-react";

export default function AgentBuilderPreview() {
  const [, setLocation] = useLocation();

  return (
    <Card className="mb-8">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>AI Agent Builder</CardTitle>
          <Button onClick={() => setLocation("/agents/builder")}>
            Open Builder
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Visual Flow Builder Preview */}
        <div className="bg-gray-50 rounded-lg p-6 border-2 border-dashed border-gray-300">
          <div className="text-center">
            <div className="mb-4">
              <div className="inline-flex space-x-4 items-center">
                <div className="flow-node start-node">
                  <Play className="h-4 w-4 text-green-600" />
                  <span>Start</span>
                </div>
                <div className="flow-arrow">→</div>
                <div className="flow-node">
                  <Brain className="h-4 w-4 text-blue-600" />
                  <span>LLM Call</span>
                </div>
                <div className="flow-arrow">→</div>
                <div className="flow-node">
                  <Wrench className="h-4 w-4 text-purple-600" />
                  <span>Tool</span>
                </div>
                <div className="flow-arrow">→</div>
                <div className="flow-node end-node">
                  <Flag className="h-4 w-4 text-red-600" />
                  <span>End</span>
                </div>
              </div>
            </div>
            <p className="text-gray-600 mb-4">Drag and drop nodes to build intelligent AI agent workflows</p>
            <div className="flex justify-center space-x-4">
              <Button variant="outline" onClick={() => setLocation("/templates")}>
                Start from Template
              </Button>
              <Button onClick={() => setLocation("/agents/builder")}>
                Build from Scratch
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

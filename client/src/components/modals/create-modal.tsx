import { useLocation } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Bot, MessageSquare } from "lucide-react";

interface CreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateModal({ open, onOpenChange }: CreateModalProps) {
  const [, setLocation] = useLocation();

  const handleCreateAgent = () => {
    setLocation("/agents/builder");
    onOpenChange(false);
  };

  const handleCreateAssistant = () => {
    setLocation("/assistants/builder");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Button
            variant="outline"
            className="w-full text-left p-4 h-auto justify-start"
            onClick={handleCreateAgent}
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Bot className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <div className="font-medium text-gray-900">AI Agent</div>
                <div className="text-sm text-gray-600">Build with flow builder or prompts</div>
              </div>
            </div>
          </Button>
          <Button
            variant="outline"
            className="w-full text-left p-4 h-auto justify-start"
            onClick={handleCreateAssistant}
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <MessageSquare className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <div className="font-medium text-gray-900">Assistant</div>
                <div className="text-sm text-gray-600">Create conversational AI assistant</div>
              </div>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

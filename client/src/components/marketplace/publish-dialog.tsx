import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Store } from "lucide-react";

const publishFormSchema = z.object({
  price: z.string().min(1, "Price is required"),
  tokenCost: z.number().min(0, "Token cost must be 0 or higher").optional(),
  description: z.string().optional(),
});

type PublishFormData = z.infer<typeof publishFormSchema>;

interface PublishDialogProps {
  itemId: string;
  itemType: "agent" | "assistant";
  itemName: string;
  trigger?: React.ReactNode;
}

export default function PublishDialog({ itemId, itemType, itemName, trigger }: PublishDialogProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<PublishFormData>({
    resolver: zodResolver(publishFormSchema),
    defaultValues: {
      price: "",
      tokenCost: 0,
      description: "",
    },
  });

  const publishMutation = useMutation({
    mutationFn: async (data: PublishFormData) => {
      const response = await apiRequest("POST", `/api/${itemType}s/${itemId}/publish`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: `${itemType === 'agent' ? 'Agent' : 'Assistant'} published to marketplace successfully`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/marketplace'] });
      queryClient.invalidateQueries({ queryKey: ['/api/marketplace/my-listings'] });
      setOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to publish ${itemType}`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: PublishFormData) => {
    publishMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm">
            <Store className="h-4 w-4 mr-2" />
            Publish to Marketplace
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Publish to Marketplace</DialogTitle>
          <DialogDescription>
            List your {itemType} "{itemName}" in the marketplace to earn money from other users.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price ($)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="9.99"
                      type="number"
                      step="0.01"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="tokenCost"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Token Cost (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="100"
                      type="number"
                      {...field}
                      onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Additional description for marketplace listing..."
                      className="resize-none"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={publishMutation.isPending}
              >
                {publishMutation.isPending ? "Publishing..." : "Publish"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
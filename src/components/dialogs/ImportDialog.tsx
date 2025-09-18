import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { FileDown, Upload, CheckCircle, AlertCircle } from "lucide-react";
import { apiClient } from "@/lib/api-client";

interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete?: (result: { imported: number; errors: number }) => void;
}

export function ImportDialog({ open, onOpenChange, onImportComplete }: ImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ imported: number; errors: number } | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setResult(null);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    setImporting(true);
    setProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const result = await apiClient.importTasks(file);
      
      clearInterval(progressInterval);
      setProgress(100);
      setResult(result);
      onImportComplete?.(result);
    } catch (error) {
      console.error("Import failed:", error);
      setResult({ imported: 0, errors: 1 });
    } finally {
      setImporting(false);
    }
  };

  const resetDialog = () => {
    setFile(null);
    setProgress(0);
    setResult(null);
    setImporting(false);
  };

  const handleClose = () => {
    resetDialog();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileDown className="h-5 w-5" />
            Import Tasks
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {!result ? (
            <>
              <div className="space-y-2">
                <label htmlFor="file" className="text-sm font-medium">
                  Select CSV File
                </label>
                <input
                  id="file"
                  type="file"
                  accept=".csv"
                  onChange={handleFileSelect}
                  className="w-full p-2 border border-input rounded-md"
                  disabled={importing}
                />
                <p className="text-xs text-muted-foreground">
                  CSV should have columns: title, description, priority, assignee, due_date, estimate_hours, tags
                </p>
              </div>

              {file && (
                <div className="p-3 bg-muted rounded-md">
                  <p className="text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              )}

              {importing && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Importing tasks...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-lg border">
                {result.errors === 0 ? (
                  <CheckCircle className="h-8 w-8 text-green-500" />
                ) : (
                  <AlertCircle className="h-8 w-8 text-yellow-500" />
                )}
                <div>
                  <h4 className="font-medium">Import Complete</h4>
                  <p className="text-sm text-muted-foreground">
                    {result.imported} tasks imported successfully
                    {result.errors > 0 && `, ${result.errors} errors encountered`}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          {!result ? (
            <>
              <Button variant="outline" onClick={handleClose} disabled={importing}>
                Cancel
              </Button>
              <Button 
                onClick={handleImport} 
                disabled={!file || importing}
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                {importing ? "Importing..." : "Import Tasks"}
              </Button>
            </>
          ) : (
            <Button onClick={handleClose} className="gap-2">
              <CheckCircle className="h-4 w-4" />
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

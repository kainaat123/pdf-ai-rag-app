import { Component, signal, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PdfAi } from '../../services/pdf-ai';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  sources?: { score: number; content: string }[];
  streaming?: boolean;
}

@Component({
  selector: 'app-pdf-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pdf-chat.html',
  styleUrl: './pdf-chat.scss',
})
export class PdfChat implements AfterViewChecked {
  @ViewChild('scrollAnchor') scrollAnchor!: ElementRef;

  selectedFile: File | null = null;
  uploading = signal(false);
  uploadedFilename = signal<string | null>(null);
  uploadError = signal<string | null>(null);
  dragOver = signal(false);

  question = '';
  asking = signal(false);
  messages = signal<ChatMessage[]>([]);

  constructor(private pdfAi: PdfAi) { }

  ngAfterViewChecked() {
    this.scrollAnchor?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file) this.handleFile(file);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragOver.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) this.handleFile(file);
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.dragOver.set(true);
  }

  onDragLeave() {
    this.dragOver.set(false);
  }

  private handleFile(file: File) {
    if (file.type !== 'application/pdf') {
      this.uploadError.set('Only PDF files are supported.');
      return;
    }
    this.selectedFile = file;
    this.upload();
  }

  upload() {
    if (!this.selectedFile) return;
    this.uploading.set(true);
    this.uploadError.set(null);
    this.pdfAi.uploadPdf(this.selectedFile).subscribe({
      next: (res) => {
        this.uploadedFilename.set(res.filename);
        this.uploading.set(false);
        this.messages.set([]); // fresh conversation for the new document
      },
      error: (err) => {
        this.uploadError.set(err?.error?.message ?? 'Upload failed. Please try again.');
        this.uploading.set(false);
      },
    });
  }

  askQuestionStream() {
    const q = this.question.trim();
    if (!q || this.asking()) return;

    this.messages.update(msgs => [...msgs, { role: 'user', content: q }]);
    this.question = '';
    this.asking.set(true);

    const assistantMsg: ChatMessage = { role: 'assistant', content: '', streaming: true };
    this.messages.update(msgs => [...msgs, assistantMsg]);

    this.pdfAi.askStream(
      q,
      (sources) => {
        this.messages.update(msgs => {
          const copy = [...msgs];
          copy[copy.length - 1] = { ...copy[copy.length - 1], sources };
          return copy;
        });
      },
      (chunk) => {
        this.messages.update(msgs => {
          const copy = [...msgs];
          const last = copy[copy.length - 1];
          copy[copy.length - 1] = { ...last, content: last.content + chunk };
          return copy;
        });
      },
    ).finally(() => {
      this.asking.set(false);
      this.messages.update(msgs => {
        const copy = [...msgs];
        copy[copy.length - 1] = { ...copy[copy.length - 1], streaming: false };
        return copy;
      });
    });
  }
}
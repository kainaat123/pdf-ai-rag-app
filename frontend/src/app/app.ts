import { Component } from '@angular/core';
import { PdfChat } from '../components/pdf-chat/pdf-chat';

@Component({
  selector: 'app-root',
  imports: [PdfChat],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
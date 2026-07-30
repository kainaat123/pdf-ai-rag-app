import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentsService } from './documents.service';
import { Res } from '@nestjs/common';
import type { Response } from 'express';

@Controller('documents')
export class DocumentsController {
  constructor(
    private readonly documentsService: DocumentsService,
  ) { }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.documentsService.upload(file);
  }

  @Post('ask')
  async ask(
    @Body() body: { question: string },
  ) {
    return this.documentsService.ask(
      body.question,
    );
  }

@Post('ask/stream')
async askStream(@Body() body: { question: string }, @Res() res: Response) {
  await this.documentsService.askStream(body.question, res);
}
}
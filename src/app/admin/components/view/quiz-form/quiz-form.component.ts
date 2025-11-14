// quiz-form.component.ts
import { Component, Input, Output, EventEmitter, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { Quiz, QuizQuestion, QuizAnswer } from '../../../../interfaces/quiz.interface';
import { QuizService } from '../../../../services/quiz.service';
import { NotificationService } from '../../../../services/notification.service';
import { Router } from '@angular/router';

export type QuizFormMode = 'create' | 'edit';

@Component({
  selector: 'app-quiz-form',
  templateUrl: './quiz-form.component.html',
  styleUrls: ['./quiz-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuizFormComponent implements OnInit {
  @Input() mode: QuizFormMode = 'create';
  @Input() quiz: Quiz | null = null;
  @Output() saved = new EventEmitter<Quiz>();
  @Output() cancelled = new EventEmitter<void>();

  formQuiz: Partial<Quiz> = this.getEmptyQuiz();
  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;  // ← НОВОЕ

  constructor(
    private quizService: QuizService,
    private notificationService: NotificationService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (this.mode === 'edit' && this.quiz) {
      this.formQuiz = this.deepCloneQuiz(this.quiz);
    }
  }

  private getEmptyQuiz(): Partial<Quiz> {
    return {
      title: '',
      titleAdm: '',
      quizShortTitle: 'unknown',
      description: '',
      descriptionAdm: '',
      descrip: '',
      firstPage: '',
      finalPage: '',
      previewImage: 'https://i.ibb.co/5X5Jxv13/quiz2.png',
      isActive: false,
      isMainView: false,
      questions: [
        {
          text: '',
          order: 1,
          answers: [
            { text: '', isCorrect: false, points: 0 },
            { text: '', isCorrect: false, points: 0 },
          ],
        },
      ],
    };
  }

  private deepCloneQuiz(quiz: Quiz): Partial<Quiz> {
    return {
      ...quiz,
      questions: quiz.questions?.map(q => ({
        ...q,
        answers: q.answers?.map(a => ({ ...a })) || [],
      })) || [],
    };
  }

  isValidImageUrl(url: string | undefined): boolean {
    if (!url?.trim()) return true;
    const validDomains = ['https://i.ibb.co', 'https://quvi.top4winners.top', 'https://votevibe.club'];
    return validDomains.some(d => url.startsWith(d)) && /\.(jpg|jpeg|png|gif)$/i.test(url);
  }

  refreshImage(): void {
    if (this.formQuiz.previewImage && !this.isValidImageUrl(this.formQuiz.previewImage)) {
      this.notificationService.showError('Неверный URL изображения');
      this.formQuiz.previewImage = '';
    }
    this.cdr.markForCheck();
  }

  validateQuiz(): boolean {
    this.errorMessage = null; // сбрасываем сразу
  
    if (!this.formQuiz.title?.trim()) {
      this.showError('Название обязательно');
      return false;
    }
    if (!this.formQuiz.titleAdm?.trim()) {
      this.showError('Название для админа обязательно');
      return false;
    }
    if (!this.formQuiz.quizShortTitle?.trim()) {
      this.showError('Короткое название обязательно');
      return false;
    }
  
    for (const [i, q] of (this.formQuiz.questions || []).entries()) {
      if (!q.text?.trim()) {
        this.showError(`Вопрос ${i + 1}: текст обязателен`);
        return false;
      }
      if (!q.answers || q.answers.length < 1) {
        this.showError(`Вопрос ${i + 1}: нужен хотя бы 1 ответ`);
        return false;
      }
      for (const [j, a] of q.answers.entries()) {
        if (!a.text?.trim()) {
          this.showError(`Вопрос ${i + 1}, ответ ${j + 1}: текст обязателен`);
          return false;
        }
      }
    }
    return true;
  }

save(): void {
  if (!this.validateQuiz()) {
    this.cdr.markForCheck();
    return;
  }

  this.isLoading = true;
  this.successMessage = null;
  this.errorMessage = null;
  this.cdr.markForCheck();

  const action$ = this.mode === 'create'
    ? this.quizService.addQuiz(this.formQuiz)
    : this.quizService.updateQuiz(this.quiz!.id, this.formQuiz);

  action$.subscribe({
    next: (savedQuiz) => {
      this.isLoading = false;
      this.successMessage = this.mode === 'create' ? 'Квиз создан!' : 'Квиз обновлён!';
      this.errorMessage = null;
      this.saved.emit(savedQuiz);
      this.cdr.markForCheck();
      this.showTempMessage('success', 'Квиз создан!');
    },
    error: (err) => {
      this.isLoading = false;
      this.errorMessage = 'Ошибка: ' + (err.message || 'Неизвестная ошибка');
      this.successMessage = null;
      this.cdr.markForCheck();
    },
  });
}

  cancel(): void {
    this.cancelled.emit();
  }

  addQuestion(): void {
    this.formQuiz.questions = this.formQuiz.questions || [];
    this.formQuiz.questions.push({
      text: '',
      order: this.formQuiz.questions.length + 1,
      answers: [
        { text: '', isCorrect: false, points: 0 },
        { text: '', isCorrect: false, points: 0 },
      ],
    });
    this.cdr.markForCheck();
  }

  addAnswer(qIndex: number): void {
    const answers = this.formQuiz.questions![qIndex].answers || [];
    answers.push({ text: '', isCorrect: false, points: 0 });
    this.cdr.markForCheck();
  }

  removeQuestion(qIndex: number): void {
    this.formQuiz.questions!.splice(qIndex, 1);
    this.formQuiz.questions!.forEach((q, i) => q.order = i + 1);
    this.cdr.markForCheck();
  }

  removeAnswer(qIndex: number, aIndex: number): void {
    this.formQuiz.questions![qIndex].answers.splice(aIndex, 1);
    this.cdr.markForCheck();
  }

  clearForm(): void {
    this.formQuiz = this.getEmptyQuiz();
    this.errorMessage = null;
    this.cdr.markForCheck();
  }
  private showTempMessage(type: 'success' | 'error', msg: string) {
    if (type === 'success') {
      this.successMessage = msg;
      this.errorMessage = null;
    } else {
      this.errorMessage = msg;
      this.successMessage = null;
    }
    this.cdr.markForCheck();
  
    setTimeout(() => {
      if (type === 'success') this.successMessage = null;
      else this.errorMessage = null;
      this.cdr.markForCheck();
    }, 5000);
  }
  private showError(message: string): void {
    this.errorMessage = message;
    this.successMessage = null;
    this.cdr.markForCheck();
  
    // Автозакрытие через 5 секунд
    setTimeout(() => {
      if (this.errorMessage === message) { // проверяем, что это та же ошибка
        this.errorMessage = null;
        this.cdr.markForCheck();
      }
    }, 5000);
  }
}
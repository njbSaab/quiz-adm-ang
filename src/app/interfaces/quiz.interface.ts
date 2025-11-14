export interface Quiz {
  // === ОСНОВНЫЕ ПОЛЯ ===
  id: number;
  title: string;
  titleAdm: string;                    // Обязательное в БД
  quizShortTitle: string;              // Обязательное в БД
  // === ОПИСАНИЯ ===
  description?: string;
  descriptionAdm?: string;
  descrip?: string;                    // Краткое описание

  // === СТРАНИЦЫ ===
  firstPage?: string;
  finalPage?: string;

  // === ВНЕШНИЙ ВИД ===
  previewImage?: string;
  isMainView?: boolean;                // Отображать на главной

  // === СТАТУС ===
  isActive: boolean;

  // === МЕТАДАННЫЕ ===
  createdAt: string;
  updatedAt: string;

  // === СТАТИСТИКА ===
  rating?: number;
  categoryId?: number | null;

  // === ДОПОЛНИТЕЛЬНО ===
  resultMessages?: Record<string, string> | null;
  quizInfo?: Record<string, any> | null;

  // === ВЛОЖЕННЫЕ ВОПРОСЫ ===
  questions: QuizQuestion[];
}

// Вопрос
export interface QuizQuestion {
  id?: number;                        // Опционально при создании
  text: string;
  image?: string | null;
  order?: number;
  answers: QuizAnswer[];
}

// Ответ
export interface QuizAnswer {
  id?: number;                        // Опционально при создании
  text: string;
  isCorrect: boolean;
  points: number;
}
<template>
  <section class="upload-page">
    <div>
      <h1>Upload</h1>
    </div>

    <div class="upload-grid">
      <el-card >
        <template #header>
          <div class="upload-card-heading">Create category</div>
        </template>
        <el-form label-position="top" @submit.prevent="submitCategory">
          <el-form-item label="Name" required>
            <el-input v-model="categoryForm.name" maxlength="100" />
          </el-form-item>
          <el-form-item label="Description">
            <el-input
              v-model="categoryForm.description"
              type="textarea"
              :rows="3"
              maxlength="2000"
            />
          </el-form-item>
          <el-button
            type="primary"
            :loading="savingCategory"
            @click="submitCategory"
          >
            Create category
          </el-button>
        </el-form>
      </el-card>

      <el-card>
        <template #header>
          <div class="upload-card-heading">Upload a book</div>
        </template>
        <el-form label-position="top" @submit.prevent="submitBook">
          <el-form-item label="Title" required>
            <el-input v-model="bookForm.title" maxlength="255" />
          </el-form-item>
          <el-form-item label="Author" required>
            <el-input v-model="bookForm.author" maxlength="255" />
          </el-form-item>
          <el-row :gutter="10">
            <el-col :span="12">
              <el-form-item label="Price" required>
                <el-input-number
                  v-model="bookForm.price"
                  :min="0"
                  :max="99999999.99"
                  :precision="2"
                  style="width: 100%;"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="Stock quantity" required>
                <el-input-number
                  v-model="bookForm.stock_quantity"
                  :min="0"
                  :max="1000000"
                  :precision="0"
                  style="width: 100%;"
                />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="Categories">
            <el-select
              v-model="bookForm.categories"
              multiple
              filterable
              placeholder="Select categories"
              style="width: 100%;"
            >
              <el-option
                v-for="category in categories"
                :key="category"
                :label="category"
                :value="category"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="Description">
            <el-input
              v-model="bookForm.description"
              type="textarea"
              :rows="3"
              maxlength="10000"
            />
          </el-form-item>
          <el-form-item label="Image">
           <el-upload
             ref="uploadRef"
              class="upload-demo"
              drag
             action=""
             accept="image/jpeg,image/png,image/webp,image/jpg"
             :auto-upload="false"
             :limit="1"
             :on-change="handleImageChange"
             :on-remove="handleImageRemove"
              style="width: 100%;"
            >
              <el-icon class="el-icon--upload"><upload-filled /></el-icon>
              <div class="el-upload__text">
                Drop file here or <em>click to upload</em>
              </div>
              <template #tip>
                <div class="el-upload__tip">
                  JPEG/PNG/WebP/GIF files up to 7 MB
                </div>
              </template>
            </el-upload>
          </el-form-item>
          <el-button
            type="primary"
            :loading="savingBook"
            @click="submitBook"
          >
            Upload book
          </el-button>
        </el-form>
      </el-card>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import type { UploadFile, UploadInstance } from 'element-plus';
import { createBook, createCategory, getCategories } from '../../../services/Data';
import { useDashboardDataBookStore } from '../../../store/useDashboardDataBookStore';

const bookStore = useDashboardDataBookStore();
const categories = ref<string[]>([]);
const savingCategory = ref(false);
const savingBook = ref(false);
const uploadRef = ref<UploadInstance>();
const imageData = ref<string | null>(null);
const categoryForm = reactive({ name: '', description: '' });
const bookForm = reactive({
  title: '',
  author: '',
  price: 0,
  stock_quantity: 0,
  description: '',
  categories: [] as string[],
});

onMounted(() => {
  void loadCategories();
});

async function loadCategories(): Promise<void> {
  try {
    const { data } = await getCategories();
    categories.value = data;
  } catch (error) {
    console.error(error);
    ElMessage.error('Failed to load categories.');
  }
}

async function submitCategory(): Promise<void> {
  const name = categoryForm.name.trim();
  if (!name) {
    ElMessage.warning('Enter a category name.');
    return;
  }

  savingCategory.value = true;
  try {
    await createCategory({
      name,
      description: categoryForm.description.trim(),
    });
    categoryForm.name = '';
    categoryForm.description = '';
    ElMessage.success('Category created.');
    loadCategories();
  } catch (error) {
    console.error(error);
    ElMessage.error('Failed to create category. It may already exist.');
  } finally {
    savingCategory.value = false;
  }
}

async function submitBook(): Promise<void> {
  if (!bookForm.title.trim() || !bookForm.author.trim()) {
    ElMessage.warning('Enter a book title and author.');
    return;
  }

  savingBook.value = true;
  try {
    await createBook({
      title: bookForm.title.trim(),
      author: bookForm.author.trim(),
      price: bookForm.price,
      stock_quantity: bookForm.stock_quantity,
      description: bookForm.description.trim(),
      categories: bookForm.categories,
      image_data: imageData.value,
    });
    await bookStore.loadBooks();
    bookForm.title = '';
    bookForm.author = '';
    bookForm.price = 0;
    bookForm.stock_quantity = 0;
    bookForm.description = '';
    bookForm.categories = [];
    imageData.value = null;
    uploadRef.value?.clearFiles();
    ElMessage.success('Book added to inventory.');
  } catch (error) {
    console.error(error);
    ElMessage.error('Failed to add book.');
  } finally {
    savingBook.value = false;
  }
}

async function handleImageChange(uploadFile: UploadFile): Promise<void> {
  const file = uploadFile.raw;
  if (!file) {
    imageData.value = null;
    return;
  }

  const allowedTypes = ['image/jpg','image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type) || file.size > 7 * 1024 * 1024) {
    imageData.value = null;
    uploadRef.value?.clearFiles();
    ElMessage.warning('Choose a JPG, JPEG, PNG, or WebP image up to 7 MB.');
    return;
  }

  try {
    imageData.value = await readImage(file);
  } catch (error) {
    imageData.value = null;
    uploadRef.value?.clearFiles();
    ElMessage.error('Failed to read the selected cover image.');
  }
}

function handleImageRemove(): void {
  imageData.value = null;
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Cover image was not read as a data URL'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read cover image'));
    reader.readAsDataURL(file);
  });
}
</script>

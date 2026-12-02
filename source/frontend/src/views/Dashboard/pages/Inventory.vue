<template>
  <div class="inventory-page">
    <div>
      <h1>Inventory</h1>
    </div>

    <el-row
      :gutter="20"
      class="summary-row"
    >
      <el-col :span="8">
        <el-card shadow="hover">
          <div class="summary-title">
            Total Inventory
          </div>

          <div class="summary-value">
            {{ bookStore.totalInventory }}
          </div>
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card shadow="hover">
          <div class="summary-title">
            Low Stock Books (&lt; {{ bookStore.emergencyThreshold }})
          </div>
          <div class="summary-value danger">
            {{ bookStore.lowStockBooks }}
          </div>
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card shadow="hover">
          <div class="summary-title">
            Inventory Value
          </div>

          <div class="summary-value">
            ${{ inventoryValueDisplay.value.toFixed(2) }}{{ inventoryValueDisplay.suffix }}
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card
      shadow="never"
      class="inventory-toolbar"
      style="margin: 20px auto 5px auto;"
    >
      <el-input
        v-model="search"
        class="inventory-search"
        placeholder="Search by title..."
        aria-label="Search books by title"
        clearable
      />
      <div class="threshold-control">
        <div class="threshold-description">
          <label for="emergency-threshold">Low-stock threshold</label>
        </div>
        <el-input-number
          id="emergency-threshold"
          v-model="EmergencyThreshold"
          :min="0"
          :precision="0"
          controls-position="right"
          aria-label="Low-stock threshold"
          @keyup.enter="setEmergencyThreshold"
        />
        <el-button
          type="primary"
          @click="setEmergencyThreshold"
        >
          Apply
        </el-button>
      </div>
    </el-card>

    <el-table
      v-loading="bookStore.loading"
      :data="filteredBooks"
      :row-class-name="tableRowClassName"
      border
      style="width: 100%;"
    >
      <el-table-column
        label="Photo"
        width="120"
      >
        <template #default="{ row }">
          <el-image
            :src="row.image_url"
            style="width:70px;height:90px"
            fit="cover"
          />
        </template>
      </el-table-column>

      <el-table-column
        prop="title"
        label="Title"
        show-overflow-tooltip
      />

      <el-table-column
        prop="author"
        label="Author"
        show-overflow-tooltip
      />

      <el-table-column
        label="Price"
        width="100"
      >
        <template #default="{ row }">
          ${{ row.price.toFixed(2) }}
        </template>
      </el-table-column>

      <el-table-column
        prop="stock_quantity"
        label="Stock"
        width="90"
      />

      <el-table-column
        prop="categories"
        label="Categories"
        min-width="220"
        show-overflow-tooltip
        :filters="categoryFilters"
        :filter-method="filterCategory"
      />

      <el-table-column
  label="Status"
  width="120"
  :filters="[
    { text: 'Low', value: 'low' },
    { text: 'Normal', value: 'normal' }
  ]"
  :filter-method="filterStatus"
>
  <template #default="{ row }">
    <el-tag
      :type="
        row.stock_quantity < bookStore.emergencyThreshold
          ? 'danger'
          : 'success'
      "
    >
      {{
        row.stock_quantity < bookStore.emergencyThreshold
          ? 'Low'
          : 'Normal'
      }}
    </el-tag>
  </template>
</el-table-column>

      <el-table-column
        label="Action"
        width="170"
        fixed="right"
      >
        <template #default="{ row }">
          <el-button
            size="small"
            @click="openBookEditor(row)"
          >
            Edit
          </el-button>
          <el-button
            type="danger"
            plain
            size="small"
            @click="openDeleteDialog(row)"
          >
            Delete
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="bookEditVisible"
      title="Edit book"
      width="min(600px, calc(100% - 32px))"
      :close-on-click-modal="!savingBookEdit"
    >
      <el-form label-position="top" @submit.prevent="saveBookChanges">
        <el-form-item label="Title" required>
          <el-input v-model="bookEditForm.title" maxlength="255" />
        </el-form-item>
        <el-form-item label="Author" required>
          <el-input v-model="bookEditForm.author" maxlength="255" />
        </el-form-item>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="Price" required>
              <el-input-number
                v-model="bookEditForm.price"
                :min="0"
                :max="99999999.99"
                :precision="2"
                controls-position="right"
                style="width: 100%;"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="Stock quantity" required>
              <el-input-number
                v-model="bookEditForm.stock_quantity"
                :min="0"
                :max="1000000"
                :precision="0"
                controls-position="right"
                style="width: 100%;"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="Categories">
          <el-select
            v-model="bookEditForm.categories"
            multiple
            filterable
            placeholder="Select categories"
            style="width: 100%;"
          >
            <el-option
              v-for="category in categoryFilters"
              :key="category.value"
              :label="category.text"
              :value="category.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="Description">
          <el-input
            v-model="bookEditForm.description"
            type="textarea"
            :rows="3"
            maxlength="10000"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="savingBookEdit" @click="bookEditVisible = false">
          Cancel
        </el-button>
        <el-button type="primary" :loading="savingBookEdit" @click="saveBookChanges">
          Save changes
        </el-button>
      </template>
    </el-dialog>

    <DeleteConfirmDialog
      v-model="deleteDialogVisible"
      title="Delete book"
      confirm-text="Delete book"
      :loading="deleting"
      @confirm="confirmDelete"
    >
      <template v-if="bookToDelete">
        Are you sure you want to delete
        <strong>{{ bookToDelete.title }}</strong>? This action cannot be undone.
        The book will also be removed from carts.
      </template>
    </DeleteConfirmDialog>

  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import DeleteConfirmDialog from '../../../components/dashboard/DeleteConfirmDialog.vue';
import { useDashboardDataBookStore } from '../../../store/useDashboardDataBookStore';
import { useTodayDataStore } from '../../../store/useTodayDataStore';
import {
  deleteBook,
  getCategories,
  updateBookData,
  type BookData,
} from '../../../services/Data';
import { compactCurrencyParts } from '../../../utils/formatCurrency';
const bookStore = useDashboardDataBookStore();
const inventoryValueDisplay = computed(() =>
  compactCurrencyParts(bookStore.totalInventoryValue),
);
const EmergencyThreshold= ref(bookStore.emergencyThreshold);
const search = ref('');
const todayDataStore = useTodayDataStore();
const categoryFilters = ref<{ text: string; value: string }[]>([]);
const bookEditVisible = ref(false);
const savingBookEdit = ref(false);
const deleteDialogVisible = ref(false);
const deleting = ref(false);
const bookToDelete = ref<BookData | null>(null);
const editingBookId = ref<number | null>(null);
const bookEditForm = reactive({
  title: '',
  author: '',
  price: 0,
  stock_quantity: 0,
  description: '',
  categories: [] as string[],
});

onMounted(() => {
  void bookStore.loadBooks();
  void loadCategoryFilters();
});

async function loadCategoryFilters(): Promise<void> {
  try {
    const { data } = await getCategories();
    categoryFilters.value = data.map((name) => ({ text: name, value: name }));
  } catch (error) {
    console.error(error);
    ElMessage.error('Failed to load category filters');
  }
}

const filteredBooks = computed(() => {
  return bookStore.books.filter((book) =>
    book.title.toLowerCase().includes(
      search.value.toLowerCase()
    )
  );
});

function filterCategory(
  value: string,
  row: any
) {
  return row.categories?.includes(value);
}


function filterStatus(
  value: string,
  row: any
) {
  const isLow =
    row.stock_quantity <
    bookStore.emergencyThreshold;

  if (value === 'low') {
    return isLow;
  }

  return !isLow;
}

function tableRowClassName({
  row,
}: {
  row: any;
}) {
  if (
    row.stock_quantity <
    bookStore.emergencyThreshold
  ) {
    return 'danger-row';
  }

  return '';
}

function setEmergencyThreshold(){
  bookStore.setEmergencyThreshold(EmergencyThreshold.value);
  todayDataStore.setEmergencyThreshold(EmergencyThreshold.value);
}

function openBookEditor(book: BookData): void {
  editingBookId.value = book.book_id;
  bookEditForm.title = book.title;
  bookEditForm.author = book.author;
  bookEditForm.price = book.price;
  bookEditForm.stock_quantity = book.stock_quantity;
  bookEditForm.description = book.description ?? '';
  bookEditForm.categories = [...book.category_names];
  bookEditVisible.value = true;
}

async function saveBookChanges(): Promise<void> {
  const bookId = editingBookId.value;
  if (!bookId) return;
  if (!bookEditForm.title.trim() || !bookEditForm.author.trim()) {
    ElMessage.warning('Enter a book title and author.');
    return;
  }

  savingBookEdit.value = true;
  try {
    await updateBookData(bookId, {
      title: bookEditForm.title.trim(),
      author: bookEditForm.author.trim(),
      price: bookEditForm.price,
      stock_quantity: bookEditForm.stock_quantity,
      description: bookEditForm.description.trim(),
      categories: bookEditForm.categories,
    });
    await bookStore.loadBooks();
    bookEditVisible.value = false;
    ElMessage.success('Book updated.');
  } catch (error) {
    console.error(error);
    ElMessage.error('Failed to update book.');
  } finally {
    savingBookEdit.value = false;
  }
}

function openDeleteDialog(book: BookData): void {
  bookToDelete.value = book;
  deleteDialogVisible.value = true;
}

async function confirmDelete(): Promise<void> {
  const book = bookToDelete.value;
  if (!book || deleting.value) return;

  deleting.value = true;
  try {
    const { data } = await deleteBook(book.book_id);
    await bookStore.loadBooks();
    deleteDialogVisible.value = false;
    bookToDelete.value = null;
    ElMessage.success('Book deleted.');
    if (data.image_cleanup_failed) {
      ElMessage.warning('The book was deleted, but its cover image could not be removed.');
    }
  } catch (error) {
    console.error(error);
    ElMessage.error('Failed to delete book.');
  } finally {
    deleting.value = false;
  }
}
</script>

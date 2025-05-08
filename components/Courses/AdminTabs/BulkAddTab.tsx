import { FontAwesome5, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function BulkAddTab() {
  const [loading, setLoading] = useState(false);
  const [csvData, setCsvData] = useState("");
  const [uploadType, setUploadType] = useState("students");
  const [csvTemplate, setCsvTemplate] = useState("");
  const [error, setError] = useState("");
  const [successCount, setSuccessCount] = useState<number | null>(null);

  const handleDownloadTemplate = () => {
    // In a real app, this would download the CSV template
    let template = "";

    if (uploadType === "students") {
      template =
        "firstName,lastName,email,matricNumber,department,level\nJohn,Doe,john.doe@example.com,2023001,Computer Science,100\nJane,Smith,jane.smith@example.com,2023002,Electrical Engineering,200";
    } else if (uploadType === "lecturers") {
      template =
        "name,email,staffId,department,specialization\nDr. John Smith,john.smith@university.edu,STAFF-001,Computer Science,Machine Learning\nProf. Jane Doe,jane.doe@university.edu,STAFF-002,Physics,Quantum Physics";
    } else if (uploadType === "courses") {
      template =
        "code,title,description,department,level,units\nCSC101,Introduction to Computing,Basic concepts of computer science,Computer Science,100,3\nEE201,Circuit Analysis,Fundamentals of electrical circuits,Electrical Engineering,200,4";
    }

    setCsvTemplate(template);
    Alert.alert(
      "Template Ready",
      "CSV template is ready for download. In a real app, this would download the file."
    );
  };

  const handleUploadCSV = async () => {
    if (!csvData.trim()) {
      setError("Please enter CSV data");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Mock upload process - In a real app, this would send to API
      setTimeout(() => {
        // Count lines to simulate successful uploads
        const lines = csvData.trim().split("\n");
        // First line is headers, so count - 1
        const count = lines.length > 1 ? lines.length - 1 : 0;

        setSuccessCount(count);
        setLoading(false);
      }, 2000);
    } catch (error) {
      console.error("Error uploading CSV:", error);
      setError(
        "Failed to process CSV data. Please check format and try again."
      );
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCsvData("");
    setSuccessCount(null);
    setError("");
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Bulk Upload</Text>
      </View>

      {successCount !== null && (
        <View style={styles.successContainer}>
          <Ionicons name="checkmark-circle" size={50} color="#4caf50" />
          <Text style={styles.successText}>
            Successfully processed {successCount} records!
          </Text>
          <TouchableOpacity style={styles.resetButton} onPress={resetForm}>
            <Text style={styles.resetButtonText}>Upload Another File</Text>
          </TouchableOpacity>
        </View>
      )}

      {successCount === null && (
        <>
          <View style={styles.uploadTypeContainer}>
            <Text style={styles.sectionTitle}>What do you want to upload?</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={uploadType}
                onValueChange={(itemValue) => {
                  setUploadType(itemValue);
                  setCsvTemplate("");
                }}
                style={styles.picker}
              >
                <Picker.Item label="Students" value="students" />
                <Picker.Item label="Lecturers" value="lecturers" />
                <Picker.Item label="Courses" value="courses" />
              </Picker>
            </View>
          </View>

          <View style={styles.templatesSection}>
            <Text style={styles.sectionTitle}>CSV Templates</Text>
            <Text style={styles.helperText}>
              Download a template for bulk uploading {uploadType}.
            </Text>

            <TouchableOpacity
              style={styles.downloadButton}
              onPress={handleDownloadTemplate}
            >
              <MaterialIcons name="download" size={18} color="#4361ee" />
              <Text style={styles.downloadButtonText}>
                Download {uploadType} template
              </Text>
            </TouchableOpacity>

            {csvTemplate !== "" && (
              <View style={styles.templatePreview}>
                <Text style={styles.templatePreviewTitle}>
                  Template Preview:
                </Text>
                <ScrollView horizontal style={styles.templateScrollView}>
                  <Text style={styles.templatePreviewText}>{csvTemplate}</Text>
                </ScrollView>
              </View>
            )}
          </View>

          <View style={styles.uploadSection}>
            <Text style={styles.sectionTitle}>Upload CSV Data</Text>
            <Text style={styles.helperText}>
              Paste your CSV data below or upload a CSV file.
            </Text>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <TextInput
              style={styles.csvInput}
              value={csvData}
              onChangeText={setCsvData}
              placeholder={`Paste your CSV data here...\nEnsure it follows the template format`}
              multiline
              numberOfLines={10}
              textAlignVertical="top"
            />

            <View style={styles.uploadActions}>
              <TouchableOpacity style={styles.uploadFileButton}>
                <FontAwesome5 name="file-csv" size={18} color="#4361ee" />
                <Text style={styles.uploadFileButtonText}>Choose CSV File</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.processButton,
                  !csvData.trim() && styles.disabledButton,
                ]}
                onPress={handleUploadCSV}
                disabled={!csvData.trim() || loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons
                      name="cloud-upload-outline"
                      size={18}
                      color="#fff"
                    />
                    <Text style={styles.processButtonText}>
                      Process CSV Data
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      <View style={styles.helpSection}>
        <Text style={styles.helpTitle}>Need Help?</Text>
        <Text style={styles.helpText}>
          • Ensure your CSV file follows the template format{"\n"}• The first
          row should contain column headers{"\n"}• Make sure all required fields
          are filled{"\n"}• For best results, avoid special characters
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  uploadTypeContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 10,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    backgroundColor: "#f9f9f9",
  },
  picker: {
    height: 50,
  },
  templatesSection: {
    marginBottom: 20,
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  helperText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  downloadButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  downloadButtonText: {
    color: "#4361ee",
    marginLeft: 6,
    fontWeight: "500",
  },
  templatePreview: {
    marginTop: 12,
    padding: 12,
    backgroundColor: "#f9f9f9",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#eee",
  },
  templatePreviewTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
    marginBottom: 8,
  },
  templateScrollView: {
    maxHeight: 80,
  },
  templatePreviewText: {
    fontFamily: "monospace",
    fontSize: 12,
    color: "#333",
  },
  uploadSection: {
    marginBottom: 20,
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  errorText: {
    color: "#ff5252",
    marginBottom: 12,
  },
  csvInput: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    padding: 12,
    fontSize: 14,
    minHeight: 150,
    fontFamily: "monospace",
  },
  uploadActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  uploadFileButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f1f1",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
  },
  uploadFileButtonText: {
    color: "#4361ee",
    marginLeft: 8,
    fontWeight: "500",
  },
  processButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4361ee",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
  },
  processButtonText: {
    color: "#fff",
    marginLeft: 8,
    fontWeight: "500",
  },
  disabledButton: {
    opacity: 0.6,
  },
  helpSection: {
    backgroundColor: "#f9f9ff",
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#4361ee",
  },
  helpTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  helpText: {
    fontSize: 14,
    color: "#555",
    lineHeight: 20,
  },
  successContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    backgroundColor: "#fff",
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  successText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#4caf50",
    marginTop: 12,
    marginBottom: 20,
    textAlign: "center",
  },
  resetButton: {
    backgroundColor: "#4361ee",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 6,
  },
  resetButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
});
